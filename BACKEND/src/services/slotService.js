const { DateTime } = require('luxon');
const Availability = require('../models/Availability');
const Session = require('../models/Session');

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

async function releaseExpiredHolds(therapistId) {
  await Session.updateMany(
    { therapist: therapistId, status: 'pending_payment', holdExpiresAt: { $lt: new Date() } },
    { $set: { status: 'expired' } }
  );
}

async function getOpenSlots(therapistId, days = 14) {
  const avail = await Availability.findOne({ therapist: therapistId });
  if (!avail) return [];

  await releaseExpiredHolds(therapistId);

  const { timezone, sessionDuration: dur, bufferMinutes: buf } = avail;
  const now = DateTime.now().setZone(timezone);
  const firstDay = now.startOf('day');
  const lastDay = firstDay.plus({ days });

  const booked = await Session.find({
    therapist: therapistId,
    status: { $in: ['confirmed', 'pending_payment'] },
    startTime: { $lt: lastDay.toJSDate() },
    endTime: { $gt: now.toJSDate() },
  });

  const slots = [];

  for (let i = 0; i < days; i++) {
    const day = firstDay.plus({ days: i });
    const dateStr = day.toISODate();
    const dayOverrides = avail.overrides.filter((o) => o.date === dateStr);

    if (dayOverrides.some((o) => o.type === 'blocked' && !o.start)) continue; // whole day off

    const windows = avail.weekly
      .filter((w) => w.dayOfWeek === day.weekday)
      .map((w) => ({ start: w.start, end: w.end }));
    dayOverrides.filter((o) => o.type === 'extra').forEach((o) => windows.push({ start: o.start, end: o.end }));

    const blocks = dayOverrides.filter((o) => o.type === 'blocked' && o.start);

    for (const w of windows) {
      let cursor = toMinutes(w.start);
      const windowEnd = toMinutes(w.end);

      while (cursor + dur <= windowEnd) {
        const start = day.set({ hour: Math.floor(cursor / 60), minute: cursor % 60 });
        const end = start.plus({ minutes: dur });
        cursor += dur + buf;

        if (start <= now) continue; // already in the past

        const inBlock = blocks.some(
          (b) => cursor - dur - buf < toMinutes(b.end) && cursor - buf > toMinutes(b.start)
        );
        if (inBlock) continue;

        const clash = booked.some(
          (b) =>
            start.toMillis() < b.endTime.getTime() + buf * 60000 &&
            end.toMillis() + buf * 60000 > b.startTime.getTime()
        );
        if (clash) continue;

        slots.push({
          start: start.toUTC().toISO(),
          end: end.toUTC().toISO(),
          durationMin: dur,
        });
      }
    }
  }

  return slots.sort((a, b) => a.start.localeCompare(b.start));
}

module.exports = { getOpenSlots, releaseExpiredHolds };