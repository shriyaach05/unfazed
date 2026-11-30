const { gstPercent, platformFeePercent } = require('../config/payments');

function priceBreakdown(subtotal) {
  const gstAmount = Math.round((subtotal * gstPercent) / 100);
  const platformFee = Math.round((subtotal * platformFeePercent) / 100);
  return {
    subtotal,
    gstPercent,
    gstAmount,
    amount: subtotal + gstAmount, // what the client pays
    platformFee,
    netAmount: subtotal - platformFee, // simplified: what the therapist keeps
  };
}

module.exports = { priceBreakdown };