const mongoose = require('mongoose');

const windowSchema = new mongoose.Schema(
  { dayOfWeek: { type: Number, min: 1, max: 7 }, start: String, end: String }, // 1 = Mon ... 7 = Sun
  { _id: false }
);

const overrideSchema = new mongoose.Schema(
  {
    date: { type: String, required: true }, // "2026-12-25"
    type: { type: String, enum: ['blocked', 'extra'], required: true },
    start: String, // blocked with no times = whole day off
    end: String,
  },
  { _id: false }
);

const availabilitySchema = new mongoose.Schema(
  {
    therapist: { type: mongoose.Schema.Types.ObjectId, ref: 'Therapist', required: true, unique: true },
    timezone: { type: String, default: 'Asia/Kolkata' },
    sessionDuration: { type: Number, enum: [30, 45, 60, 90], default: 60 },
    bufferMinutes: { type: Number, min: 0, max: 60, default: 10 },
    weekly: { type: [windowSchema], default: [] },
    overrides: { type: [overrideSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Availability', availabilitySchema);