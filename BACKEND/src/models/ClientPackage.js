const mongoose = require('mongoose');

const clientPackageSchema = new mongoose.Schema(
  {
    therapist: { type: mongoose.Schema.Types.ObjectId, ref: 'Therapist', required: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    package: { type: mongoose.Schema.Types.ObjectId, ref: 'Package', required: true },
    name: String, // snapshot, so later edits to the package don't rewrite history
    sessionsTotal: { type: Number, required: true },
    sessionsUsed: { type: Number, default: 0 },
    perSessionRate: { type: Number, required: true },
    validityDays: { type: Number, required: true },
    status: { type: String, enum: ['pending', 'active', 'expired'], default: 'pending' },
    purchasedAt: Date,
    expiresAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('ClientPackage', clientPackageSchema);