const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    therapist: { type: mongoose.Schema.Types.ObjectId, ref: 'Therapist', required: true, index: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    session: { type: mongoose.Schema.Types.ObjectId, ref: 'Session' },
    clientPackage: { type: mongoose.Schema.Types.ObjectId, ref: 'ClientPackage' },
    kind: { type: String, enum: ['session', 'package'], required: true },
    description: String,
    currency: { type: String, default: 'INR' },
    subtotal: { type: Number, required: true },
    gstPercent: Number, // snapshot of the rate used
    gstAmount: Number,
    amount: { type: Number, required: true }, // total charged
    platformFee: Number,
    netAmount: Number,
    status: { type: String, enum: ['created', 'captured', 'failed', 'needs_refund'], default: 'created' },
    gatewayOrderId: { type: String, index: true },
    gatewayTransactionId: String,
    invoiceNumber: String,
    invoiceToken: String, // lets the client open their own invoice without logging in
    paidAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema);