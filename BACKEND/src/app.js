const express = require('express');
const cors = require('cors');
const errorHandler = require('./middleware/errorHandler');

const app = express();
app.set('trust proxy', 1); // so req.ip is the real client IP behind Render

const paymentRoutes = require('./routes/paymentRoutes');
const { webhook } = require('./controllers/paymentController');

// CLIENT_URL may be one origin or a comma-separated list (e.g. production + Vercel previews).
// Trailing slashes are stripped because browsers send origins without them.
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);
app.set('allowedOrigins', allowedOrigins); // reused by server.js for Socket.IO CORS
app.use(cors({ origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins }));
app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), webhook);

app.use(express.json());

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
});

const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);
const therapistRoutes = require('./routes/therapistRoutes');
app.use('/api/therapists', therapistRoutes);

const schedulingRoutes = require('./routes/schedulingRoutes');
app.use('/api/scheduling', schedulingRoutes);

const clientRoutes = require('./routes/clientRoutes');
app.use('/api/clients', clientRoutes);

app.use('/api/payments', paymentRoutes);

const noteRoutes = require('./routes/noteRoutes');
const portalRoutes = require('./routes/portalRoutes');
app.use('/api/notes', noteRoutes);
app.use('/api/portal', portalRoutes);

const chatRoutes = require('./routes/chatRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
app.use('/api/chat', chatRoutes);
app.use('/api/notifications', notificationRoutes);

const subscriptionRoutes = require('./routes/subscriptionRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
app.use('/api/subscription', subscriptionRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use(errorHandler);

module.exports = app;