const { DateTime, IANAZone } = require('luxon');

// Times are shown in the recipient's own timezone (this is where Module 2's timezone work pays off)
const fmt = (date, tz) => {
  const zone = tz && IANAZone.isValidZone(tz) ? tz : 'Asia/Kolkata';
  return DateTime.fromJSDate(date).setZone(zone).toFormat('ccc, d LLL yyyy, h:mm a ZZZZ');
};
const appUrl = () => process.env.CLIENT_URL || 'http://localhost:5173';
const money = (paise) => `Rs. ${(paise / 100).toFixed(2)}`;

// Each template returns a list of messages: who gets it, on which channels
module.exports = {
  'booking.confirmed': ({ session, therapist, client, therapistTz }) => {
    const intake = client.intakeToken
      ? `\n\nPlease complete your intake form before the session:\n${appUrl()}/${therapist.slug}/intake/${client.intakeToken}`
      : '';
    return [
      {
        role: 'client',
        channels: ['email', 'whatsapp'],
        subject: `Your session with ${therapist.name} is confirmed`,
        body: `Hi ${client.name},\n\nYour ${session.durationMin}-minute session with ${therapist.name} is confirmed for ${fmt(session.startTime, client.timezone)}.${intake}\n\nSee you then!`,
      },
      {
        role: 'therapist',
        channels: ['email'],
        subject: `New booking: ${client.name}`,
        body: `${client.name} booked a ${session.durationMin}-minute session on ${fmt(session.startTime, therapistTz)}.`,
      },
    ];
  },

  'payment.captured': ({ payment, therapist, client, therapistTz }) => [
    {
      role: 'client',
      channels: ['email', 'whatsapp'],
      subject: `Payment received: ${money(payment.amount)}`,
      body: `Hi ${client.name},\n\nWe received your payment of ${money(payment.amount)} for ${payment.description}.\nInvoice number: ${payment.invoiceNumber}.\n\nThank you!`,
    },
    {
      role: 'therapist',
      channels: ['email'],
      subject: `Payment received from ${client.name}`,
      body: `${client.name} paid ${money(payment.amount)} (${payment.description}) on ${fmt(payment.paidAt, therapistTz)}. Your share after fees: ${money(payment.netAmount)}.`,
    },
  ],

  'session.reminder': ({ session, therapist, client }) => [
    {
      role: 'client',
      channels: ['email', 'whatsapp'],
      subject: `Reminder: your session with ${therapist.name}`,
      body: `Hi ${client.name},\n\nA reminder that your session with ${therapist.name} is on ${fmt(session.startTime, client.timezone)}.`,
    },
  ],

  'session.followup': ({ therapist, client }) => [
    {
      role: 'client',
      channels: ['email', 'whatsapp'],
      subject: `How did your session go?`,
      body: `Hi ${client.name},\n\nThank you for your session with ${therapist.name}. If you'd like to book your next one:\n${appUrl()}/${therapist.slug}/book`,
    },
  ],
};