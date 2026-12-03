const mongoose = require('mongoose');

const sessionNoteSchema = new mongoose.Schema(
  {
    therapist: { type: mongoose.Schema.Types.ObjectId, ref: 'Therapist', required: true, index: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    session: { type: mongoose.Schema.Types.ObjectId, ref: 'Session' }, // optional link
    type: { type: String, enum: ['private', 'shared'], default: 'private', required: true },
    format: { type: String, enum: ['freeform', 'soap', 'dap'], default: 'freeform' },
    title: { type: String, trim: true, maxlength: 200, default: '' },
    content: { type: String, required: true, maxlength: 60000 }, // sanitized HTML
    sharedAt: Date,
  },
  { timestamps: true }
);

sessionNoteSchema.index({ client: 1, type: 1, createdAt: -1 });

module.exports = mongoose.model('SessionNote', sessionNoteSchema);