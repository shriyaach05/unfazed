// Usage: node scripts/seedAnalytics.js your-therapist-email@example.com
// Creates 6 demo clients plus ~6 months of sessions and payments. Re-running replaces only the demo data.
require('dotenv').config();
const mongoose = require('mongoose');
const Therapist = require('../src/models/Therapist');
const Client = require('../src/models/Client');
const Session = require('../src/models/Session');
const Payment = require('../src/models/Payment');
const { priceBreakdown } = require('../src/services/pricing');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const therapist = await Therapist.findOne({ email: (process.argv[2] || '').toLowerCase() });
  if (!therapist) {
    console.log('Therapist not found. Usage: node scripts/seedAnalytics.js <email>');
    process.exit(1);
  }

  const old = await Client.find({ therapist: therapist._id, email: /@demo\.test$/ }).select('_id');
  const oldIds = old.map((c) => c._id);
  await Payment.deleteMany({ client: { $in: oldIds } });
  await Session.deleteMany({ client: { $in: oldIds } });
  await Client.deleteMany({ _id: { $in: oldIds } });

  const names = ['Asha', 'Bilal', 'Chitra', 'Dev', 'Esha', 'Farhan'];
  const clients = await Client.insertMany(
    names.map((n, i) => ({
      therapist: therapist._id,
      name: `${n} Demo`,
      email: `${n.toLowerCase()}@demo.test`,
      status: i < 5 ? 'active' : 'inactive',
      tags: ['demo'],
    }))
  );

  const rate = therapist.sessionRatePaise || 50000;
  const now = new Date();
  const sessions = [];
  const payments = [];

  for (let m = 0; m < 6; m++) {
    const count = 3 + (6 - m); // more activity in recent months
    for (let k = 0; k < count; k++) {
      const start = new Date(now.getFullYear(), now.getMonth() - m, 1 + Math.floor(Math.random() * 26), 9 + Math.floor(Math.random() * 8), 0);
      if (start >= now) continue;
      const client = clients[Math.floor(Math.random() * clients.length)];
      const noShow = Math.random() < 0.15;
      const _id = new mongoose.Types.ObjectId();

      sessions.push({
        _id,
        therapist: therapist._id,
        client: client._id,
        startTime: start,
        endTime: new Date(start.getTime() + 3600000),
        durationMin: 60,
        status: noShow ? 'no_show' : 'completed',
      });

      if (!noShow) {
        payments.push({
          therapist: therapist._id,
          client: client._id,
          session: _id,
          kind: 'session',
          description: 'Therapy session (demo)',
          currency: 'INR',
          ...priceBreakdown(rate),
          status: 'captured',
          gatewayOrderId: `order_demo_${_id}`,
          gatewayTransactionId: `pay_demo_${_id}`,
          invoiceNumber: `INV-DEMO-${String(_id).slice(-6).toUpperCase()}`,
          paidAt: start,
        });
      }
    }
  }

  await Session.insertMany(sessions);
  await Payment.insertMany(payments);
  console.log(`Seeded ${clients.length} clients, ${sessions.length} sessions, ${payments.length} payments`);
  await mongoose.disconnect();
})();