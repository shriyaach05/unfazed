const bus = require('./eventBus');
const Session = require('../models/Session');
const Payment = require('../models/Payment');
const Therapist = require('../models/Therapist');
const Client = require('../models/Client');
const Availability = require('../models/Availability');
const Notification = require('../models/Notification');
const templates = require('./notificationTemplates');

const channels = {
  email: require('./channels/emailChannel'),
  whatsapp: require('./channels/whatsappChannel'),
};

async function loadContext({ sessionId, paymentId }) {
  const payment = paymentId ? await Payment.findById(paymentId) : null;
  const session = await Session.findById(sessionId || payment?.session);
  if (!session) return null;

  const [therapist, client, avail] = await Promise.all([
    Therapist.findById(session.therapist).select('name email slug'),
    Client.findById(session.client).select('+intakeToken'),
    Availability.findOne({ therapist: session.therapist }).select('timezone'),
  ]);
  if (!therapist || !client) return null;
  return { session, payment, therapist, client, therapistTz: avail?.timezone };
}

async function dispatch(event, ctx) {
  const refId = ctx.payment?._id || ctx.session._id;

  for (const m of templates[event](ctx)) {
    const person = m.role === 'client' ? ctx.client : ctx.therapist;

    for (const channel of m.channels) {
      const to = channel === 'email' ? person.email : person.phone;
      if (!to) continue; // e.g. client gave no phone number, so skip WhatsApp

      let record;
      try {
        record = await Notification.create({
          therapist: ctx.therapist._id,
          client: ctx.client._id,
          session: ctx.session._id,
          event,
          channel,
          recipientRole: m.role,
          to,
          subject: m.subject,
          body: m.body,
          dedupeKey: `${event}:${refId}:${channel}:${m.role}`,
        });
      } catch (err) {
        if (err.code === 11000) continue; // this event already notified this person
        throw err;
      }

      try {
        const result = await channels[channel].send({ to, subject: m.subject, body: m.body });
        record.status = result.status;
        if (result.status === 'sent') record.sentAt = new Date();
      } catch (err) {
        record.status = 'failed';
        record.error = String(err.message).slice(0, 300);
      }
      await record.save();
    }
  }
}

function init() {
  ['booking.confirmed', 'payment.captured', 'session.reminder', 'session.followup'].forEach((event) => {
    bus.on(event, async (payload) => {
      try {
        const ctx = await loadContext(payload);
        if (ctx) await dispatch(event, ctx);
      } catch (err) {
        // a notification problem must never break a booking or a payment
        console.error(`[notifications] ${event} failed:`, err.message);
      }
    });
  });
}

module.exports = { init };