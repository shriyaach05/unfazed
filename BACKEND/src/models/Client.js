const mongoose = require('mongoose');

const consentSchema = new mongoose.Schema({
  type: { type: String, default: 'therapy_consent', immutable: true },
  version: { type: String, required: true, immutable: true },
  text: { type: String, required: true, immutable: true },
  acceptedAt: { type: Date, required: true, immutable: true },
  ipAddress: { type: String, immutable: true },
  userAgent: { type: String, immutable: true },
});

const clientSchema = new mongoose.Schema(
  {
    therapist: { type: mongoose.Schema.Types.ObjectId, ref: 'Therapist', required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, default: '' },
    timezone: { type: String, default: '' },
    status: { type: String, enum: ['active', 'inactive', 'archived'], default: 'active' },
    tags: { type: [String], default: [] },

    intake: {
      completedAt: Date,
      demographics: { age: Number, gender: String, occupation: String, city: String },
      presentingConcern: String,
      history: { previousTherapy: Boolean, medications: String, relevantHistory: String },
      emergencyContact: { name: String, phone: String },
    },

    consents: { type: [consentSchema], default: [] },
    intakeToken: { type: String, select: false }, // never returned by normal queries
    portalToken: { type: String, select: false, unique: true, sparse: true },
  },
  { timestamps: true }
);

// One client record per email per therapist
clientSchema.index({ therapist: 1, email: 1 }, { unique: true });

module.exports = mongoose.model('Client', clientSchema);