const SubscriptionTierConfig = require('../models/SubscriptionTierConfig');
const Therapist = require('../models/Therapist');
const { getEntitlementSummary } = require('../services/entitlementService');

exports.listTiers = async (req, res, next) => {
  try {
    res.json(await SubscriptionTierConfig.find().sort({ order: 1 }).select('key name order monthlyPricePaise features'));
  } catch (err) {
    next(err);
  }
};

exports.getMine = async (req, res, next) => {
  try {
    res.json(await getEntitlementSummary(req.therapistId));
  } catch (err) {
    next(err);
  }
};

// Demo plan switch: no billing. Real billing (e.g. Razorpay Subscriptions) is out of scope.
exports.changeTier = async (req, res, next) => {
  try {
    const tier = typeof req.body.tier === 'string' ? await SubscriptionTierConfig.findOne({ key: req.body.tier }) : null;
    if (!tier) return res.status(400).json({ message: 'Unknown plan' });
    await Therapist.updateOne({ _id: req.therapistId }, { subscriptionTier: tier.key });
    res.json(await getEntitlementSummary(req.therapistId));
  } catch (err) {
    next(err);
  }
};