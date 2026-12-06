module.exports = {
  reminderHoursBefore: Number(process.env.REMINDER_HOURS_BEFORE ?? 24),
  followupDelayMinutes: Number(process.env.FOLLOWUP_DELAY_MINUTES ?? 60),
  schedulerIntervalMs: 60 * 1000,
};