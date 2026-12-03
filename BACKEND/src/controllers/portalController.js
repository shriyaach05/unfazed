const Client = require('../models/Client');
const Session = require('../models/Session');
const { findSharedNotes, toClientView } = require('../services/noteSerializer');

exports.getPortal = async (req, res, next) => {
  try {
    const { token } = req.params;
    if (!/^[a-f0-9]{48}$/.test(token)) return res.status(404).json({ message: 'Link not found' });

    const client = await Client.findOne({ portalToken: token }).populate('therapist', 'name slug');
    if (!client || client.status === 'archived') return res.status(404).json({ message: 'Link not found' });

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