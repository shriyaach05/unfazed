const mongoose = require('mongoose');
const Client = require('../models/Client');
const Session = require('../models/Session');
const Payment = require('../models/Payment');
const ClientPackage = require('../models/ClientPackage');
const consent = require('../config/consent');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const str = (v) => (typeof v === 'string' ? v.trim().slice(0, 2000) : '');
const cleanTags = (tags) =>
  Array.isArray(tags) ? tags.map((t) => str(t)).filter(Boolean).slice(0, 10) : [];
const SORTABLE = ['name', 'status', 'lastSession', 'createdAt'];
const STATUSES = ['active', 'inactive', 'archived'];

const crypto = require('crypto');
const { canAccess } = require('../services/entitlementService');
const { sendUpgradeRequired } = require('../middleware/entitlementMiddleware');
// ---------- therapist (logged in) ----------

// Sortable, filterable client table
exports.listClients = async (req, res, next) => {
  try {
    const { search, status, tag, sort, order } = req.query;

    const match = { therapist: new mongoose.Types.ObjectId(req.therapistId) };
    if (typeof status === 'string' && status) match.status = status;
    if (typeof tag === 'string' && tag) match.tags = tag;
    if (typeof search === 'string' && search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      match.$or = [{ name: rx }, { email: rx }];
    }

    const sortField = SORTABLE.includes(sort) ? sort : 'name';
    const sortDir = order === 'desc' ? -1 : 1;
    const now = new Date();

    const clients = await Client.aggregate([
      { $match: match },
      { $lookup: { from: 'sessions', localField: '_id', foreignField: 'client', as: 'sessions' } },

      {
        $addFields: {
          pastSessions: {
            $filter: {
              input: '$sessions',
              as: 's',
              cond: {
                $and: [
                  { $in: ['$$s.status', ['confirmed', 'completed', 'no_show']] },
                  { $lt: ['$$s.startTime', now] },
                ],
              },
            },
          },
        },
      },

      {
        $addFields: {
          sessionCount: { $size: '$pastSessions' },
          lastSession: { $max: '$pastSessions.startTime' },
          intakeDone: { $cond: [{ $ifNull: ['$intake.completedAt', false] }, true, false] },
        },
      },
      // the table never needs the private details
      { $project: { sessions: 0, pastSessions: 0, intake: 0, consents: 0, intakeToken: 0 } },
      { $sort: { [sortField]: sortDir, _id: 1 } },
    ]).collation({ locale: 'en' }); // case-insensitive name sorting

    res.json(clients);
  } catch (err) {
    next(err);
  }
};

exports.createClient = async (req, res, next) => {
  try {
    const { name, email, phone, tags } = req.body;
    if (!str(name) || !/^\S+@\S+\.\S+$/.test(email || ''))
      return res.status(400).json({ message: 'Name and a valid email are required' });

    const client = await Client.create({
      therapist: req.therapistId,
      name: str(name),
      email,
      phone: str(phone),
      tags: cleanTags(tags),
    });
    res.status(201).json(client);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'A client with this email already exists' });
    next(err);
  }
};

// Profile page: client + session history (payments and notes arrive in Modules 4 and 5)
exports.getClient = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Client not found' });

    const client = await Client.findOne({ _id: req.params.id, therapist: req.therapistId });
    if (!client) return res.status(404).json({ message: 'Client not found' });

    const [sessions, payments, packages] = await Promise.all([
      Session.find({ client: client._id }).sort({ startTime: -1 }),
      Payment.find({ client: client._id }).sort({ createdAt: -1 }).select('-invoiceToken'),
      ClientPackage.find({ client: client._id, status: 'active' }),
    ]);

    res.json({ client, sessions, payments, packages, notes: [] });
  } catch (err) {
    next(err);
  }
};


exports.updateClient = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Client not found' });

    const updates = {};
    if (str(req.body.name)) updates.name = str(req.body.name);
    if (typeof req.body.phone === 'string') updates.phone = str(req.body.phone);
    if (STATUSES.includes(req.body.status)) updates.status = req.body.status;
    if (Array.isArray(req.body.tags)) updates.tags = cleanTags(req.body.tags);

    if (updates.status === 'active') {
      const existing = await Client.findOne({ _id: req.params.id, therapist: req.therapistId }).select('status');
      if (!existing) return res.status(404).json({ message: 'Client not found' });
      if (existing.status !== 'active') {
        const gate = await canAccess(req.therapistId, 'activeClients');
        if (!gate.allowed) return sendUpgradeRequired(res, gate);
      }
    }

    const client = await Client.findOneAndUpdate(
      { _id: req.params.id, therapist: req.therapistId },
      updates,
      { new: true }
    );
    if (!client) return res.status(404).json({ message: 'Client not found' });
    res.json(client);
  } catch (err) {
    next(err);
  }
};

// ---------- client (one-time token link) ----------

// Only returns what the form header needs, never stored intake data
exports.getIntakeForm = async (req, res, next) => {
  try {
    const client = await Client.findOne({ intakeToken: req.params.token }).populate('therapist', 'name');
    if (!client) return res.status(404).json({ message: 'This intake link is invalid or already used' });

    res.json({ clientName: client.name, therapistName: client.therapist.name, consent });
  } catch (err) {
    next(err);
  }
};

exports.submitIntake = async (req, res, next) => {
  try {
    const { demographics = {}, presentingConcern, history = {}, emergencyContact = {}, consentAccepted } = req.body;

    if (!str(presentingConcern))
      return res.status(400).json({ message: 'Please tell us what brings you to therapy' });
    if (consentAccepted !== true) return res.status(400).json({ message: 'Consent is required to continue' });

    const now = new Date();

    // Matching on the token AND unsetting it makes this single-use, even if submitted twice at once
    const client = await Client.findOneAndUpdate(
      { intakeToken: req.params.token },
      {
        $set: {
          intake: {
            completedAt: now,
            demographics: {
              age: Number(demographics.age) || undefined,
              gender: str(demographics.gender),
              occupation: str(demographics.occupation),
              city: str(demographics.city),
            },
            presentingConcern: str(presentingConcern),
            history: {
              previousTherapy: history.previousTherapy === true,
              medications: str(history.medications),
              relevantHistory: str(history.relevantHistory),
            },
            emergencyContact: { name: str(emergencyContact.name), phone: str(emergencyContact.phone) },
          },
        },
        $push: {
          consents: {
            version: consent.version,
            text: consent.text,
            acceptedAt: now, // server time, never the browser's
            ipAddress: req.ip,
            userAgent: req.get('user-agent'),
          },
        },
        $unset: { intakeToken: '' },
      },
      { new: true }
    );

    if (!client) return res.status(404).json({ message: 'This intake link is invalid or already used' });
    res.json({ message: 'Thank you, your intake form and consent have been recorded.' });
  } catch (err) {
    next(err);
  }
};

// Creating a new link invalidates the old one
exports.createPortalLink = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Client not found' });
    const token = crypto.randomBytes(24).toString('hex'); // 48 hex characters
    const client = await Client.findOneAndUpdate({ _id: req.params.id, therapist: req.therapistId }, { portalToken: token });
    if (!client) return res.status(404).json({ message: 'Client not found' });
    res.json({ token });
  } catch (err) {
    next(err);
  }
};

exports.revokePortalLink = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Client not found' });
    const client = await Client.findOneAndUpdate({ _id: req.params.id, therapist: req.therapistId }, { $unset: { portalToken: '' } });
    if (!client) return res.status(404).json({ message: 'Client not found' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};