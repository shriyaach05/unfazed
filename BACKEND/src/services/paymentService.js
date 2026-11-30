const crypto = require('crypto');
const Payment = require('../models/Payment');
const Session = require('../models/Session');
const ClientPackage = require('../models/ClientPackage');

async function finalizePayment(orderId, gatewayPaymentId) {
  const now = new Date();

  // Atomic: only the FIRST caller (browser callback or webhook) flips this to captured
  const payment = await Payment.findOneAndUpdate(
    { gatewayOrderId: orderId, status: { $in: ['created', 'failed'] } },
    {
      $set: {
        status: 'captured',
        gatewayTransactionId: gatewayPaymentId,
        paidAt: now,
        invoiceToken: crypto.randomBytes(24).toString('hex'),
      },
    },
    { new: true }
  );

  // Already processed (or unknown order): just return what exists
  if (!payment) return Payment.findOne({ gatewayOrderId: orderId });

  payment.invoiceNumber = `INV-${now.toISOString().slice(0, 10).replace(/-/g, '')}-${payment._id
    .toString()
    .slice(-6)
    .toUpperCase()}`;
  await payment.save();

  const session = await Session.findById(payment.session);
  if (session && session.status === 'pending_payment') {
    session.status = 'confirmed';
    session.holdExpiresAt = undefined;
    await session.save();
  } else if (session && session.status === 'expired') {
    // Paid after the hold expired: try to take the slot back
    try {
      session.status = 'confirmed';
      session.holdExpiresAt = undefined;
      await session.save();
    } catch (err) {
      if (err.code !== 11000) throw err;
      payment.status = 'needs_refund'; // someone else booked it meanwhile
      await payment.save();
    }
  }

  if (payment.kind === 'package' && payment.status === 'captured' && payment.clientPackage) {
    const cp = await ClientPackage.findById(payment.clientPackage);
    if (cp && cp.status === 'pending') {
      cp.status = 'active';
      cp.purchasedAt = now;
      cp.expiresAt = new Date(now.getTime() + cp.validityDays * 86400000);
      await cp.save();
    }
  }

  // Module 6: notificationService.send('payment.captured', ...) goes here
  return payment;
}

module.exports = { finalizePayment };