// A ready-made therapist account for anyone reviewing the project.
//
//   email:    demo@unfazed.test
//   password: Demo@1234
//
// It also creates two private client links (see DEMO.portalToken / DEMO.intakeToken) so the
// client portal and intake form can be tried without an account.
//
// It is (re)created every time the server starts, with fresh sample data dated relative to
// "now", and it is put on the Premium plan so every feature can be tried. Turn it off in
// production by setting DEMO_MODE=false.
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const Therapist = require('../models/Therapist');
const Availability = require('../models/Availability');
const Client = require('../models/Client');
const Session = require('../models/Session');
const SessionNote = require('../models/SessionNote');
const Package = require('../models/Package');
const Payment = require('../models/Payment');
const { priceBreakdown } = require('./pricing');

const DEMO = {
  email: 'demo@unfazed.test',
  password: 'Demo@1234',
  name: 'Dr. Demo Therapist',
  slug: 'dr-demo',
  // Fixed private links so reviewers can try the client side too:
  portalToken: 'demo-portal-asha', // /dr-demo/portal/demo-portal-asha  (client portal for Asha Rao)
  intakeToken: 'demo-intake-dev', //  /dr-demo/intake/demo-intake-dev   (intake form for Dev Mehta)
};
const RATE = 150000; // paise, i.e. Rs 1,500
const HOUR_MS = 3600000;

// Hours are UTC. 4-11 UTC is 9:30 am - 4:30 pm in India.
const utc = (y, m, d, h) => new Date(Date.UTC(y, m, d, h, 0, 0, 0));
const daysFromNow = (n, h) => {
  const d = new Date();
  return utc(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + n, h);
};

// Pure function (no database): builds every document the demo needs. Easy to test.
function buildDemoData(therapistId) {
  const T = therapistId;
  const now = new Date();

  const people = [
    ['Asha Rao', 'asha', 'active', ['anxiety'], true],
    ['Bilal Khan', 'bilal', 'active', ['sleep', 'stress'], true],
    ['Chitra Nair', 'chitra', 'active', ['grief'], true],
    ['Dev Mehta', 'dev', 'active', ['burnout'], false],
    ['Esha Kapoor', 'esha', 'active', [], false],
    ['Farhan Ali', 'farhan', 'inactive', ['relationships'], false],
  ];

  const clients = people.map(([name, handle, status, tags, intakeDone], i) => ({
    _id: new mongoose.Types.ObjectId(),
    therapist: T,
    name,
    email: `${handle}@demo.test`,
    phone: `+91 98${String(10000000 + i * 1111111).slice(0, 8)}`,
    timezone: 'Asia/Kolkata',
    status,
    tags,
    consents: [
      {
        version: 'v1',
        text: 'I understand therapy involves discussing personal matters, and that my information stays confidential except where the law requires otherwise.',
        acceptedAt: daysFromNow(-40 - i, 5),
        ipAddress: '203.0.113.7',
      },
    ],
    ...(i === 0 && { portalToken: DEMO.portalToken }),
    ...(i === 3 && { intakeToken: DEMO.intakeToken }),
    ...(intakeDone && {
      intake: {
        completedAt: daysFromNow(-38 - i, 6),
        demographics: { age: 27 + i * 3, gender: ['Female', 'Male', 'Female'][i % 3], occupation: ['Designer', 'Engineer', 'Teacher'][i % 3], city: ['Pune', 'Mumbai', 'Delhi'][i % 3] },
        presentingConcern: ['Feeling constantly on edge at work.', 'Trouble sleeping and racing thoughts.', 'Coping with the loss of a parent.'][i % 3],
        history: { previousTherapy: i % 2 === 0, medications: '', relevantHistory: 'Nothing significant.' },
        emergencyContact: { name: 'Family member', phone: '+91 99999 00000' },
      },
    }),
  }));
  const active = clients.filter((c) => c.status === 'active');

  const sessions = [];
  const payments = [];
  const addSession = (client, start, status, withPayment) => {
    const _id = new mongoose.Types.ObjectId();
    sessions.push({ _id, therapist: T, client: client._id, startTime: start, endTime: new Date(start.getTime() + HOUR_MS), durationMin: 60, status });
    if (withPayment) {
      payments.push({
        therapist: T,
        client: client._id,
        session: _id,
        kind: 'session',
        description: 'Therapy session',
        currency: 'INR',
        ...priceBreakdown(RATE),
        status: 'captured',
        gatewayOrderId: `order_demo_${_id}`,
        gatewayTransactionId: `pay_demo_${_id}`,
        invoiceNumber: `INV-DEMO-${String(_id).slice(-6).toUpperCase()}`,
        paidAt: start,
      });
    }
    return _id;
  };

  // Six months of history, busier recently, with the occasional no-show.
  for (let m = 0; m < 6; m++) {
    const count = 4 + (5 - m);
    for (let k = 0; k < count; k++) {
      const start = utc(now.getUTCFullYear(), now.getUTCMonth() - m, 2 + k * 3, 4 + ((k * 2) % 8));
      if (start >= daysFromNow(-2, 0)) continue; // keep the last two days for "needs an outcome"
      const client = active[(k + m) % active.length];
      const noShow = (k + m) % 7 === 3;
      addSession(client, start, noShow ? 'no_show' : 'completed', !noShow);
    }
  }
  // Happened already but not yet marked: shows up under "Needs an outcome".
  addSession(active[0], daysFromNow(-1, 5), 'confirmed', true);
  addSession(active[1], daysFromNow(-2, 7), 'confirmed', true);
  // Upcoming bookings.
  [[1, 5, 0], [2, 8, 1], [4, 6, 2], [6, 9, 3]].forEach(([d, h, c]) => addSession(active[c], daysFromNow(d, h), 'confirmed', true));

  const notes = [
    { client: clients[0], type: 'shared', format: 'freeform', title: 'A breathing exercise to try', content: '<h3>Try this before meetings</h3><p>Breathe in for four counts, hold for four, and out for six. Repeat five times.</p>', sharedAt: daysFromNow(-5, 6) },
    {
      client: clients[0], type: 'private', format: 'soap', title: 'Session 4: SOAP',
      content: '<h3>Subjective</h3><p>Reports fewer panic episodes this week.</p><h3>Objective</h3><p>Calm, engaged, good eye contact.</p><h3>Assessment</h3><p>Progress with grounding techniques.</p><h3>Plan</h3><p>Continue weekly sessions; introduce thought records.</p>',
    },
    { client: clients[1], type: 'private', format: 'freeform', title: 'First session', content: '<p>Initial assessment. Main concerns are sleep and work stress. Agreed on weekly sessions.</p>' },
  ].map((n) => ({ therapist: T, client: n.client._id, type: n.type, format: n.format, title: n.title, content: n.content, ...(n.sharedAt && { sharedAt: n.sharedAt }) }));

  const availability = {
    therapist: T,
    timezone: 'Asia/Kolkata',
    sessionDuration: 60,
    bufferMinutes: 10,
    weekly: [1, 2, 3, 4, 5].map((dayOfWeek) => ({ dayOfWeek, start: '10:00', end: '18:00' })),
    overrides: [],
  };
  const packages = [{ therapist: T, name: 'Starter pack', sessionCount: 6, perSessionRate: 140000, validityDays: 90 }];

  return { clients, sessions, payments, notes, availability, packages };
}

async function ensureDemoAccount() {
  const password_hash = await bcrypt.hash(DEMO.password, 10);
  const therapist = await Therapist.findOneAndUpdate(
    { email: DEMO.email },
    {
      $set: {
        name: DEMO.name,
        password_hash,
        bio: 'This is a demo account for reviewing the project. I work with adults dealing with anxiety, burnout and life transitions, using a warm, practical approach.',
        specializations: ['Anxiety', 'Burnout', 'Relationships', 'Sleep'],
        languages: ['English', 'Hindi'],
        sessionRatePaise: RATE,
        subscriptionTier: 'premium',
      },
      $setOnInsert: { email: DEMO.email, slug: DEMO.slug },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // Start from a clean slate so dates stay fresh and reviewers' changes don't pile up.
  const id = therapist._id;
  await Promise.all([
    Payment.deleteMany({ therapist: id }),
    Session.deleteMany({ therapist: id }),
    SessionNote.deleteMany({ therapist: id }),
    Package.deleteMany({ therapist: id }),
    Client.deleteMany({ therapist: id }),
    Availability.deleteMany({ therapist: id }),
  ]);

  const d = buildDemoData(id);
  await Client.insertMany(d.clients);
  await Session.insertMany(d.sessions);
  await Payment.insertMany(d.payments);
  await SessionNote.insertMany(d.notes);
  await Package.insertMany(d.packages);
  await Availability.create(d.availability);

  console.log(`Demo account ready: ${DEMO.email} / ${DEMO.password} (public page: /${therapist.slug})`);
}

module.exports = { ensureDemoAccount, buildDemoData, DEMO };