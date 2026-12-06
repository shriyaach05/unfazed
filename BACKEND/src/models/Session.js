const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
  {
    therapist: { type: mongoose.Schema.Types.ObjectId, ref: 'Therapist', required: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    startTime: { type: Date, required: true }, // UTC
    endTime: { type: Date, required: true },
    durationMin: { type: Number, required: true },
    status: {
      type: String,
      enum: ['pending_payment', 'confirmed', 'cancelled', 'expired', 'completed', 'no_show'],
      default: 'confirmed',
    },
    holdExpiresAt: Date,
    usedPackage: { type: mongoose.Schema.Types.ObjectId, ref: 'ClientPackage' },
    reminderSentAt: Date,
    followupSentAt: Date,
  },
  { timestamps: true }
);

// Database-level double-booking guard: two CONFIRMED sessions can't share a start time
sessionSchema.index(
  { therapist: 1, startTime: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ['pending_payment', 'confirmed'] } } }
);

module.exports = mongoose.model('Session', sessionSchema);