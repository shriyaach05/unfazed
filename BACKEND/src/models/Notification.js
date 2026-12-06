const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    therapist: { type: mongoose.Schema.Types.ObjectId, ref: 'Therapist', required: true, index: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
    session: { type: mongoose.Schema.Types.ObjectId, ref: 'Session' },
    event: { type: String, required: true },
    channel: { type: String, enum: ['email', 'whatsapp'], required: true },
    recipientRole: { type: String, enum: ['client', 'therapist'], required: true },
    to: { type: String, required: true },
    subject: String,
    body: String,
    // queued = waiting, sent = delivered, logged = stub mode (printed, not delivered), failed = error
    status: { type: String, enum: ['queued', 'sent', 'logged', 'failed'], default: 'queued' },
    error: String,
    sentAt: Date,
    dedupeKey: { type: String, unique: true, sparse: true }, // the same event can never message the same person twice
  },
  { timestamps: true }
);

module.exports = mongoose.model('Notification', notificationSchema);