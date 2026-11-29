const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
  {
    therapist: { type: mongoose.Schema.Types.ObjectId, ref: 'Therapist', required: true },
    // Temporary guest details. In Module 3 these become a ref to the Client model.
    clientName: { type: String, required: true, trim: true },
    clientEmail: { type: String, required: true, lowercase: true },
    clientPhone: { type: String, default: '' },
    clientTimezone: { type: String, default: '' },
    startTime: { type: Date, required: true }, // UTC
    endTime: { type: Date, required: true },
    durationMin: { type: Number, required: true },
    status: { type: String, enum: ['confirmed', 'cancelled', 'completed', 'no_show'], default: 'confirmed' },
  },
  { timestamps: true }
);

// Database-level double-booking guard: two CONFIRMED sessions can't share a start time
sessionSchema.index(
  { therapist: 1, startTime: 1 },
  { unique: true, partialFilterExpression: { status: 'confirmed' } }
);

module.exports = mongoose.model('Session', sessionSchema);