const mongoose = require('mongoose');
const Payment = require('../models/Payment');
const Package = require('../models/Package');
const Therapist = require('../models/Therapist');
const paymentGateway = require('../services/paymentGateway');
const { finalizePayment } = require('../services/paymentService');
const { streamInvoice } = require('../services/invoiceService');
const { gstPercent } = require('../config/payments');

const toPaise = (rupees) => Math.round(Number(rupees) * 100);

// ---------- client side ----------

exports.verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const ok = paymentGateway.verifyPaymentSignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });
    if (!ok) return res.status(400).json({ message: 'Payment verification failed' });

    const payment = await finalizePayment(razorpay_order_id, razorpay_payment_id);
    if (!payment) return res.status(404).json({ message: 'Order not found' });
    if (payment.status === 'needs_refund')
      return res.status(409).json({ message: 'Your payment was received but the slot was taken. Please contact your therapist for a refund.' });

    res.json({ status: payment.status, invoiceToken: payment.invoiceToken, invoiceNumber: payment.invoiceNumber });
  } catch (err) {
    next(err);
  }
};

// Raw body (Buffer): mounted in app.js BEFORE express.json()
exports.webhook = async (req, res, next) => {
  try {
    if (!paymentGateway.verifyWebhookSignature(req.body, req.get('x-razorpay-signature')))
      return res.status(400).json({ message: 'Invalid signature' });

    const event = paymentGateway.parseWebhookEvent(req.body);
    if (event?.type === 'paid') await finalizePayment(event.orderId, event.paymentId);
    if (event?.type === 'failed')
      await Payment.updateOne({ gatewayOrderId: event.orderId, status: 'created' }, { status: 'failed' });

    res.json({ received: true }); // always 200 for valid signatures, so the gateway doesn't retry forever
  } catch (err) {
    next(err);
  }
};

exports.publicPricing = async (req, res, next) => {
  try {
    const therapist = await Therapist.findOne({ slug: req.params.slug }).select('_id sessionRatePaise');
    if (!therapist) return res.status(404).json({ message: 'Profile not found' });
    const packages = await Package.find({ therapist: therapist._id, active: true }).select('name sessionCount perSessionRate validityDays');
    res.json({ packages, sessionRatePaise: therapist.sessionRatePaise, gstPercent });
  } catch (err) {
    next(err);
  }
};

exports.invoiceByToken = async (req, res, next) => {
  try {
    const payment = await Payment.findOne({ invoiceToken: req.params.token, status: 'captured' }).populate('client', 'name email');
    if (!payment) return res.status(404).json({ message: 'Invoice not found' });
    const therapist = await Therapist.findById(payment.therapist).select('name slug');
    streamInvoice(res, { payment, therapist, client: payment.client });
  } catch (err) {
    next(err);
  }
};

// ---------- therapist side ----------

exports.myPayments = async (req, res, next) => {
  try {
    const therapistId = new mongoose.Types.ObjectId(req.therapistId);
    const [payments, totals] = await Promise.all([
      Payment.find({ therapist: therapistId }).sort({ createdAt: -1 }).limit(100).populate('client', 'name email').select('-invoiceToken'),
      Payment.aggregate([
        { $match: { therapist: therapistId, status: 'captured' } },
        { $group: { _id: null, gross: { $sum: '$amount' }, net: { $sum: '$netAmount' }, count: { $sum: 1 } } },
      ]),
    ]);
    res.json({ payments, totals: totals[0] || { gross: 0, net: 0, count: 0 } });
  } catch (err) {
    next(err);
  }
};

exports.invoiceForTherapist = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Invoice not found' });
    const payment = await Payment.findOne({ _id: req.params.id, therapist: req.therapistId, status: 'captured' }).populate('client', 'name email');
    if (!payment) return res.status(404).json({ message: 'Invoice not found' });
    const therapist = await Therapist.findById(req.therapistId).select('name slug');
    streamInvoice(res, { payment, therapist, client: payment.client });
  } catch (err) {
    next(err);
  }
};

exports.myPackages = async (req, res, next) => {
  try {
    res.json(await Package.find({ therapist: req.therapistId, active: true }).sort({ sessionCount: 1 }));
  } catch (err) {
    next(err);
  }
};

exports.createPackage = async (req, res, next) => {
  try {
    const { name, sessionCount, perSessionRate, validityDays } = req.body;
    const rate = toPaise(perSessionRate);
    if (!name?.trim()) return res.status(400).json({ message: 'Package name is required' });
    if (![3, 6, 12].includes(sessionCount)) return res.status(400).json({ message: 'Packages are 3, 6 or 12 sessions' });
    if (!(rate >= 100)) return res.status(400).json({ message: 'Enter a per-session rate of at least ₹1' });
    const days = Number(validityDays) || 90;
    if (days < 1 || days > 365) return res.status(400).json({ message: 'Validity must be 1 to 365 days' });

    const pkg = await Package.create({ therapist: req.therapistId, name: name.trim(), sessionCount, perSessionRate: rate, validityDays: days });
    res.status(201).json(pkg);
  } catch (err) {
    next(err);
  }
};

exports.deletePackage = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Package not found' });
    // soft delete: clients who already bought it keep their credits
    const pkg = await Package.findOneAndUpdate({ _id: req.params.id, therapist: req.therapistId }, { active: false });
    if (!pkg) return res.status(404).json({ message: 'Package not found' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};