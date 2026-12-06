const { canAccess, describeBlock } = require('../services/entitlementService');

// One shape for every "blocked by plan" response, so the UI handles them all the same way
function sendUpgradeRequired(res, result) {
  return res.status(403).json({
    code: 'UPGRADE_REQUIRED',
    feature: result.feature,
    message: describeBlock(result),
    limit: result.limit,
    used: result.used,
    currentPlan: result.tier.name,
    upgradeTo: result.upgradeTo,
  });
}

// For routes where the whole route is gated (must come after the auth middleware)
const requireFeature = (featureKey) => async (req, res, next) => {
  try {
    const result = await canAccess(req.therapistId, featureKey);
    if (!result.allowed) return sendUpgradeRequired(res, result);
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { requireFeature, sendUpgradeRequired };