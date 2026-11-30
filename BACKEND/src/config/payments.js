module.exports = {
  currency: 'INR',
  platformFeePercent: Number(process.env.PLATFORM_FEE_PERCENT ?? 5),
  gstPercent: Number(process.env.GST_PERCENT ?? 18),
  holdMinutes: Number(process.env.SLOT_HOLD_MINUTES ?? 10),
};