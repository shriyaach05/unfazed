const mongoose = require('mongoose');
const SessionNote = require('../models/SessionNote');
const Client = require('../models/Client');
const Session = require('../models/Session');
const sanitizeNote = require('../utils/sanitizeNote');
const { toTherapistView } = require('../services/noteSerializer');
const { canAccess } = require('../services/entitlementService');
const { sendUpgradeRequired } = require('../middleware/entitlementMiddleware');

const TYPES = ['private', 'shared'];
const FORMATS = ['freeform', 'soap', 'dap'];
const MAX_CONTENT = 50000;

const ownsClient = (therapistId, clientId) =>
  mongoose.isValidObjectId(clientId) ? Client.exists({ _id: clientId, therapist: therapistId }) : null;

async function sessionBelongs(therapistId, clientId, sessionId) {
  if (!sessionId) return true; // no link is fine
  if (!mongoose.isValidObjectId(sessionId)) return false;
  return !!(await Session.exists({ _id: sessionId, therapist: therapistId, client: clientId }));
}

// Validate and clean only the fields a user may set. therapist/client ids never come from here.
function cleanFields(body) {
  const out = {};
  const errors = [];
  if (body.title !== undefined) out.title = String(body.title).trim().slice(0, 200);
  if (body.format !== undefined) {
    if (!FORMATS.includes(body.format)) errors.push('Invalid note format');
    else out.format = body.format;
  }
  if (body.type !== undefined) {
    if (!TYPES.includes(body.type)) errors.push('Type must be private or shared');
    else out.type = body.type;
  }
  if (body.content !== undefined) {
    if (typeof body.content !== 'string' || body.content.length > MAX_CONTENT) errors.push('Note content is invalid or too long');
    else {
      out.content = sanitizeNote(body.content);
      if (!out.content.replace(/<[^>]*>/g, '').trim()) errors.push('Note cannot be empty');
    }
  }
  return { out, errors };
}

exports.listNotes = async (req, res, next) => {
  try {
    if (!(await ownsClient(req.therapistId, req.query.client)))
      return res.status(404).json({ message: 'Client not found' });

    const notes = await SessionNote.find({ therapist: req.therapistId, client: req.query.client }).sort({ createdAt: -1 });
    res.json(notes.map(toTherapistView));
  } catch (err) {
    next(err);
  }
};

exports.createNote = async (req, res, next) => {
  try {
    const clientId = req.body.client;
    if (!(await ownsClient(req.therapistId, clientId))) return res.status(404).json({ message: 'Client not found' });

    const { out, errors } = cleanFields(req.body);
    if (out.content === undefined && errors.length === 0) errors.push('Note content is required');
    if (errors.length) return res.status(400).json({ message: errors[0] });
    if (!(await sessionBelongs(req.therapistId, clientId, req.body.session)))
      return res.status(400).json({ message: 'Invalid session' });

    if (out.format && out.format !== 'freeform') {
      const gate = await canAccess(req.therapistId, 'noteTemplates');
      if (!gate.allowed) return sendUpgradeRequired(res, gate);
    }

    const type = out.type || 'private'; // safe default
    const note = await SessionNote.create({
      therapist: req.therapistId,
      client: clientId,
      session: req.body.session || undefined,
      ...out,
      type,
      sharedAt: type === 'shared' ? new Date() : undefined,
    });
    res.status(201).json(toTherapistView(note));
  } catch (err) {
    next(err);
  }
};

exports.updateNote = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Note not found' });

    // therapist in the filter: you can only ever touch your own notes
    const note = await SessionNote.findOne({ _id: req.params.id, therapist: req.therapistId });
    if (!note) return res.status(404).json({ message: 'Note not found' });

    const { out, errors } = cleanFields(req.body);
    if (errors.length) return res.status(400).json({ message: errors[0] });

    if (out.format && out.format !== 'freeform' && out.format !== note.format) {
      const gate = await canAccess(req.therapistId, 'noteTemplates');
      if (!gate.allowed) return sendUpgradeRequired(res, gate);
    }

    if (req.body.session !== undefined) {
      if (!(await sessionBelongs(req.therapistId, note.client, req.body.session)))
        return res.status(400).json({ message: 'Invalid session' });
      note.session = req.body.session || undefined;
    }
    if (out.type && out.type !== note.type) {
      note.type = out.type;
      note.sharedAt = out.type === 'shared' ? new Date() : undefined;
    }
    ['title', 'format', 'content'].forEach((f) => {
      if (out[f] !== undefined) note[f] = out[f];
    });

    await note.save();
    res.json(toTherapistView(note));
  } catch (err) {
    next(err);
  }
};

exports.deleteNote = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Note not found' });
    const note = await SessionNote.findOneAndDelete({ _id: req.params.id, therapist: req.therapistId });
    if (!note) return res.status(404).json({ message: 'Note not found' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};