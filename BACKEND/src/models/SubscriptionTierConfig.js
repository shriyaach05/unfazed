const mongoose = require('mongoose');

// Numbers are caps (null = unlimited). Booleans are flags.
const featuresSchema = new mongoose.Schema(
  {
    activeClients: { type: Number, default: null },
    noteTemplates: { type: Boolean, default: false },
    analyticsMonths: { type: Number, default: 1 },
    noShowAnalytics: { type: Boolean, default: false },
  },
  { _id: false }
);

const tierSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true },
    order: { type: Number, required: true }, // higher = bigger plan
    monthlyPricePaise: { type: Number, default: 0, min: 0 },
    isDefault: { type: Boolean, default: false },
    features: { type: featuresSchema, default: () => ({}) },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SubscriptionTierConfig', tierSchema);