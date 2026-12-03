const SessionNote = require('../models/SessionNote');

// Therapist view: everything they need
const toTherapistView = (n) => ({
  id: n._id,
  client: n.client,
  session: n.session,
  type: n.type,
  format: n.format,
  title: n.title,
  content: n.content,
  sharedAt: n.sharedAt,
  createdAt: n.createdAt,
  updatedAt: n.updatedAt,
});

// Client view: an ALLOW-list. A new field on the model never reaches clients by accident.
const toClientView = (n) => ({ id: n._id, title: n.title, content: n.content, sharedAt: n.sharedAt });

// The ONLY function client-facing code may use to load notes.
// 'shared' is hard-coded (never read from the request) and `select` limits the fields.
const findSharedNotes = (clientId) =>
  SessionNote.find({ client: clientId, type: 'shared' }).select('title content sharedAt').sort({ sharedAt: -1 });

module.exports = { toTherapistView, toClientView, findSharedNotes };