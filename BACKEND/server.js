require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const app = require('./src/app');
const connectDB = require('./src/config/db');
const initChat = require('./src/sockets/chatSocket');
const notificationService = require('./src/services/notificationService');
const { startScheduler } = require('./src/services/scheduler');
const { ensureDefaultTiers } = require('./src/services/entitlementService');
const { ensureDemoAccount } = require('./src/services/demoAccount');

const PORT = process.env.PORT || 5000;

// Socket.IO must share an HTTP server with Express. app.listen() alone never starts it.
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: app.get('allowedOrigins') },
});
initChat(io);

connectDB().then(async () => {
  await ensureDefaultTiers(); // creates Free / Pro / Premium in the database if they don't exist yet
  // Demo therapist for reviewers (demo@unfazed.test / Demo@1234). Set DEMO_MODE=false to disable.
  if (process.env.DEMO_MODE !== 'false') {
    await ensureDemoAccount().catch((err) => console.error('Demo account setup failed:', err.message));
  }
  notificationService.init(); // registers the event-bus listeners (emails, WhatsApp, reminders)
  startScheduler(); // session reminders + follow-ups
  server.listen(PORT, () => console.log(`API running on port ${PORT}`));
});