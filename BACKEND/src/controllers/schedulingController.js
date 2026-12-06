const { DateTime, IANAZone } = require('luxon');
const Availability = require('../models/Availability');
const Session = require('../models/Session');
const Therapist = require('../models/Therapist');

const crypto = require('crypto');
const Client = require('../models/Client');

const Package = require('../models/Package');
const ClientPackage = require('../models/ClientPackage');
const Payment = require('../models/Payment');
const paymentGateway = require('../services/paymentGateway');
const { priceBreakdown } = require('../services/pricing');
const { currency, holdMinutes } = require('../config/payments');
const { getOpenSlots, releaseExpiredHolds } = require('../services/slotService');

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const validWindow = (w) => HHMM.test(w.start) && HHMM.test(w.end) && w.start < w.end;

const bus = require('../services/eventBus');
const mongoose = require('mongoose');
const { canAccess } = require('../services/entitlementService');

// ---------- therapist (logged in) ----------
exports.getMyAvailability = async (req, res, next) => {
  try {
    const avail = await Availability.findOne({ therapist: req.therapistId });
    res.json(
      avail || { timezone: 'Asia/Kolkata', sessionDuration: 60, bufferMinutes: 10, weekly: [], overrides: [] }
    );
  } catch (err) {
    next(err);
  }
};

exports.updateMyAvailability = async (req, res, next) => {
  try {
    const { timezone, sessionDuration, bufferMinutes, weekly = [], overrides = [] } = req.body;

    if (!IANAZone.isValidZone(timezone)) return res.status(400).json({ message: 'Invalid timezone' });
    if (![30, 45, 60, 90].includes(sessionDuration))
      return res.status(400).json({ message: 'Session length must be 30, 45, 60 or 90 minutes' });
    if (!(bufferMinutes >= 0 && bufferMinutes <= 60))
      return res.status(400).json({ message: 'Buffer must be between 0 and 60 minutes' });
    if (!weekly.every((w) => w.dayOfWeek >= 1 && w.dayOfWeek <= 7 && validWindow(w)))
      return res.status(400).json({ message: 'Each weekly window needs a valid start before end' });
    if (
      !overrides.every(
        (o) =>
          /^\d{4}-\d{2}-\d{2}$/.test(o.date) &&
          (o.type === 'blocked' ? !o.start || validWindow(o) : validWindow(o))
      )
    )
      return res.status(400).json({ message: 'Invalid date override' });

    const avail = await Availability.findOneAndUpdate(
      { therapist: req.therapistId },
      { timezone, sessionDuration, bufferMinutes, weekly, overrides },
      { new: true, upsert: true, runValidators: true }
    );
    res.json(avail);
  } catch (err) {
    next(err);
  }
};

exports.getMySessions = async (req, res, next) => {
  try {
    const sessions = await Session.find({
      therapist: req.therapistId,
      status: 'confirmed',
      startTime: { $gte: new Date() },
    })
      .sort({ startTime: 1 })
      .limit(50)
      .populate('client', 'name email');
    res.json(sessions);
  } catch (err) {
    next(err);
  }
};

// ---------- public (clients) ----------
exports.getSlots = async (req, res, next) => {
  try {
    const therapist = await Therapist.findOne({ slug: req.params.slug }).select('_id');
    if (!therapist) return res.status(404).json({ message: 'Profile not found' });

    const days = Math.min(parseInt(req.query.days) || 14, 30);
    res.json({ slots: await getOpenSlots(therapist._id, days) });
  } catch (err) {
    next(err);
  }
};

exports.bookSlot = async (req, res, next) => {
  try {
    const { start, clientName, clientEmail, clientPhone, clientTimezone, packageId } = req.body;

    if (!clientName?.trim() || !/^\S+@\S+\.\S+$/.test(clientEmail || ''))
      return res.status(400).json({ message: 'Name and a valid email are required' });

    const startUtc = DateTime.fromISO(start || '', { zone: 'utc' });
    if (!startUtc.isValid) return res.status(400).json({ message: 'Invalid start time' });

    const therapist = await Therapist.findOne({ slug: req.params.slug }).select('_id sessionRatePaise');
    if (!therapist) return res.status(404).json({ message: 'Profile not found' });

    await releaseExpiredHolds(therapist._id);
    const slots = await getOpenSlots(therapist._id, 30);
    const slot = slots.find((s) => s.start === startUtc.toUTC().toISO());
    if (!slot) return res.status(409).json({ message: 'That slot is no longer available' });

    // find or create this therapist's client record
    const email = clientEmail.toLowerCase().trim();
    let client = await Client.findOne({ therapist: therapist._id, email });
    if (!client) {
      const gate = await canAccess(therapist._id, 'activeClients');
      if (!gate.allowed)
        // the public booker never sees plan details
        return res.status(403).json({ message: 'This therapist is not accepting new clients right now' });
      client = new Client({ therapist: therapist._id, name: clientName.trim(), email, phone: clientPhone, timezone: clientTimezone });
    }
    if (!client.intake?.completedAt) client.intakeToken = crypto.randomBytes(24).toString('hex');
    await client.save();

    // How is this session paid for?
    let pkg = null;
    let creditPackage = null;
    if (packageId) {
      pkg = await Package.findOne({ _id: packageId, therapist: therapist._id, active: true });
      if (!pkg) return res.status(400).json({ message: 'That package is not available' });
    } else {
      // existing package with credits left? use one (atomic, so two bookings can't spend the same credit)
      creditPackage = await ClientPackage.findOneAndUpdate(
        { client: client._id, status: 'active', expiresAt: { $gt: new Date() }, $expr: { $lt: ['$sessionsUsed', '$sessionsTotal'] } },
        { $inc: { sessionsUsed: 1 } },
        { new: true, sort: { expiresAt: 1 } }
      );
    }

    const subtotal = pkg ? pkg.sessionCount * pkg.perSessionRate : therapist.sessionRatePaise;
    const needsPayment = !creditPackage && subtotal > 0;

    let session;
    try {
      session = await Session.create({
        therapist: therapist._id,
        client: client._id,
        startTime: new Date(slot.start),
        endTime: new Date(slot.end),
        durationMin: slot.durationMin,
        status: needsPayment ? 'pending_payment' : 'confirmed',
        holdExpiresAt: needsPayment ? new Date(Date.now() + holdMinutes * 60000) : undefined,
        usedPackage: creditPackage?._id,
      });
    } catch (err) {
      if (creditPackage) await ClientPackage.updateOne({ _id: creditPackage._id }, { $inc: { sessionsUsed: -1 } });
      if (err.code === 11000) return res.status(409).json({ message: 'That slot was just booked by someone else' });
      throw err;
    }

    const base = { id: session._id, start: slot.start, end: slot.end, intakeToken: client.intakeToken || null };
    if (!needsPayment) {
      bus.emit('booking.confirmed', { sessionId: session._id });
      return res.status(201).json({ ...base, needsPayment: false });
    }

    const pricing = priceBreakdown(subtotal);
    const payment = await Payment.create({
      therapist: therapist._id,
      client: client._id,
      session: session._id,
      kind: pkg ? 'package' : 'session',
      description: pkg ? `${pkg.name} (${pkg.sessionCount} sessions)` : 'Therapy session',
      currency,
      ...pricing,
    });

    let order;
    try {
      order = await paymentGateway.createOrder({
        amount: pricing.amount,
        currency,
        receipt: String(payment._id),
        notes: { sessionId: String(session._id), kind: payment.kind },
      });
    } catch (err) {
      // release the hold so the slot isn't stuck
      await Session.updateOne({ _id: session._id }, { status: 'cancelled' });
      await Payment.updateOne({ _id: payment._id }, { status: 'failed' });
      throw err;
    }

    payment.gatewayOrderId = order.orderId;
    if (pkg) {
      const cp = await ClientPackage.create({
        therapist: therapist._id,
        client: client._id,
        package: pkg._id,
        name: pkg.name,
        sessionsTotal: pkg.sessionCount,
        sessionsUsed: 1, // this booking is the first use
        perSessionRate: pkg.perSessionRate,
        validityDays: pkg.validityDays,
      });
      payment.clientPackage = cp._id;
    }
    await payment.save();

    res.status(201).json({
      ...base,
      needsPayment: true,
      order,
      holdExpiresAt: session.holdExpiresAt,
    });
  } catch (err) {
    next(err);
  }
};

exports.pendingOutcome = async (req, res, next) => {
  try {
    const sessions = await Session.find({ therapist: req.therapistId, status: 'confirmed', endTime: { $lt: new Date() } })
      .sort({ startTime: -1 })
      .limit(50)
      .populate('client', 'name');
    res.json(sessions);
  } catch (err) {
    next(err);
  }
};

exports.setOutcome = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Session not found' });
    const { status } = req.body;
    if (!['completed', 'no_show', 'cancelled'].includes(status)) return res.status(400).json({ message: 'Invalid status' });

    const filter = { _id: req.params.id, therapist: req.therapistId, status: 'confirmed' };
    if (status === 'cancelled') filter.startTime = { $gt: new Date() }; // cancel only before it starts
    else filter.endTime = { $lte: new Date() }; // outcomes only after it ended

    const session = await Session.findOneAndUpdate(filter, { status }, { new: true });
    if (!session) return res.status(409).json({ message: 'That session cannot be changed to this status' });

    // a cancelled session that used a package credit gives the credit back
    if (status === 'cancelled' && session.usedPackage) {
      await ClientPackage.updateOne({ _id: session.usedPackage }, { $inc: { sessionsUsed: -1 } });
    }
    res.json({ id: session._id, status: session.status });
  } catch (err) {
    next(err);
  }
};