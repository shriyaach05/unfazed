const Session = require('../models/Session');
const bus = require('./eventBus');
const { reminderHoursBefore, followupDelayMinutes, schedulerIntervalMs } = require('../config/notifications');

async function tick() {
  const now = new Date();

  // Reminders: confirmed sessions starting within the next N hours that haven't been reminded
  const remindUntil = new Date(now.getTime() + reminderHoursBefore * 3600000);
  for (let i = 0; i < 100; i++) {
    // findOneAndUpdate is atomic: each session is claimed exactly once
    const s = await Session.findOneAndUpdate(
      { status: 'confirmed', reminderSentAt: null, startTime: { $gt: now, $lte: remindUntil } },
      { $set: { reminderSentAt: now } }
    );
    if (!s) break;
    bus.emit('session.reminder', { sessionId: s._id });
  }

  // Follow-ups: sessions that ended at least X minutes ago (but not days ago, e.g. after downtime)
  const endedBefore = new Date(now.getTime() - followupDelayMinutes * 60000);
  const endedAfter = new Date(now.getTime() - 24 * 3600000);
  for (let i = 0; i < 100; i++) {
    const s = await Session.findOneAndUpdate(
      { status: { $in: ['confirmed', 'completed'] }, followupSentAt: null, endTime: { $lte: endedBefore, $gte: endedAfter } },
      { $set: { followupSentAt: now } }
    );
    if (!s) break;
    bus.emit('session.followup', { sessionId: s._id });
  }
}

function startScheduler() {
  setInterval(() => tick().catch((err) => console.error('[scheduler]', err.message)), schedulerIntervalMs);
}

module.exports = { startScheduler };