const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    therapist: { type: mongoose.Schema.Types.ObjectId, ref: 'Therapist', required: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    sender: { type: String, enum: ['therapist', 'client'], required: true },
    body: { type: String, required: true, trim: true, maxlength: 2000 },
    readAt: Date,
  },
  { timestamps: true }
);

messageSchema.index({ client: 1, createdAt: -1 });

module.exports = mongoose.model('Message', messageSchema);