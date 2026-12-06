const Client = require('../models/Client');
const Session = require('../models/Session');
const { findSharedNotes, toClientView } = require('../services/noteSerializer');
const Message = require('../models/Message');
const toMessage = require('../utils/toMessage');

async function clientFromToken(token) {
  if (!/^[a-f0-9]{48}$/.test(token)) return null;
  const client = await Client.findOne({ portalToken: token }).populate('therapist', 'name slug');
  return client && client.status !== 'archived' ? client : null;
}

exports.getPortal = async (req, res, next) => {
  try {
    const client = await clientFromToken(req.params.token);
    if (!client) return res.status(404).json({ message: 'Link not found' });

    const [notes, sessions] = await Promise.all([
      findSharedNotes(client._id), // the only way notes are loaded here
      Session.find({ client: client._id, status: 'confirmed', startTime: { $gte: new Date() } })
        .sort({ startTime: 1 })
        .select('startTime endTime durationMin'),
    ]);

    res.json({
      clientName: client.name,
      therapistName: client.therapist.name,
      therapistSlug: client.therapist.slug,
      sessions: sessions.map((s) => ({ id: s._id, start: s.startTime, end: s.endTime, durationMin: s.durationMin })),
      notes: notes.map(toClientView),
    });
  } catch (err) {
    next(err);
  }
};

exports.getMessages = async (req, res, next) => {
  try {
    const client = await clientFromToken(req.params.token);
    if (!client) return res.status(404).json({ message: 'Link not found' });
    const msgs = await Message.find({ client: client._id }).sort({ createdAt: -1 }).limit(100);
    res.json(msgs.reverse().map(toMessage));
  } catch (err) {
    next(err);
  }
};