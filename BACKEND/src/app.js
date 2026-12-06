const express = require('express');
const cors = require('cors');
const errorHandler = require('./middleware/errorHandler');

const app = express();

const paymentRoutes = require('./routes/paymentRoutes');
const { webhook } = require('./controllers/paymentController');

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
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

app.set('trust proxy', 1); // so req.ip is the real client IP behind Render (put this near the top, after `const app = express();`)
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