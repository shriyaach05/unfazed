const Therapist = require('../models/Therapist');
const Client = require('../models/Client');
const SubscriptionTierConfig = require('../models/SubscriptionTierConfig');
const defaultTiers = require('../config/defaultTiers');

// Every gated feature: how to measure usage (if it's a cap) and how a tier value allows it.
// Adding a feature = one entry here + one value per tier. No route changes.
const FEATURES = {
  activeClients: {
    usage: (therapistId) => Client.countDocuments({ therapist: therapistId, status: 'active' }),
    allows: (value, used) => value === null || used < value,
  },
  noteTemplates: { allows: (value) => value === true },
  analyticsMonths: { allows: (value) => value === null || value > 0 },
  noShowAnalytics: { allows: (value) => value === true },
};

const MESSAGES = {
  activeClients: (r) => `You've reached your plan's limit of ${r.limit} active clients.`,
  noteTemplates: () => 'SOAP and DAP note templates are not included in your plan.',
  analyticsMonths: () => 'Analytics are not included in your plan.',
  noShowAnalytics: () => 'No-show analytics are not included in your plan.',
};

const describeBlock = (r) =>
  MESSAGES[r.feature] ? MESSAGES[r.feature](r) : 'This feature is not included in your plan.';

async function getTierFor(therapistId) {
  const therapist = await Therapist.findById(therapistId).select('subscriptionTier');
  let tier = therapist?.subscriptionTier ? await SubscriptionTierConfig.findOne({ key: therapist.subscriptionTier }) : null;
  if (!tier) tier = await SubscriptionTierConfig.findOne({ isDefault: true });
  if (!tier) throw new Error('No subscription tiers are configured');
  return tier;
}

// THE function. Every gated route or controller goes through this.
async function canAccess(therapistId, featureKey) {
  const def = FEATURES[featureKey];
  if (!def) throw new Error(`Unknown feature: ${featureKey}`); // typos fail loudly

  const tier = await getTierFor(therapistId);
  const value = tier.features[featureKey];
  const used = def.usage ? await def.usage(therapistId) : undefined;
  const allowed = def.allows(value, used);

  // if blocked, find the cheapest higher plan that would allow it
  let upgradeTo = null;
  if (!allowed) {
    const higher = await SubscriptionTierConfig.find({ order: { $gt: tier.order } }).sort({ order: 1 });
    const next = higher.find((t) => def.allows(t.features[featureKey], used));
    if (next) upgradeTo = { key: next.key, name: next.name, monthlyPricePaise: next.monthlyPricePaise };
  }

  return { allowed, feature: featureKey, limit: value, used, tier: { key: tier.key, name: tier.name }, upgradeTo };
}

// Everything the UI needs in one call
async function getEntitlementSummary(therapistId) {
  const results = await Promise.all(Object.keys(FEATURES).map((k) => canAccess(therapistId, k)));
  const features = {};
  for (const r of results) {
    features[r.feature] = {
      allowed: r.allowed,
      limit: r.limit,
      used: r.used,
      upgradeTo: r.upgradeTo,
      message: r.allowed ? null : describeBlock(r),
    };
  }
  return { tier: results[0].tier, features };
}

// Inserts only tiers that don't exist yet, so later edits in the database are never overwritten
async function ensureDefaultTiers() {
  for (const t of defaultTiers) {
    await SubscriptionTierConfig.updateOne({ key: t.key }, { $setOnInsert: t }, { upsert: true });
  }
}

module.exports = { canAccess, describeBlock, getEntitlementSummary, ensureDefaultTiers };