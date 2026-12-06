require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const app = require('./src/app');
const connectDB = require('./src/config/db');
const initChat = require('./src/sockets/chatSocket');
const notifications = require('./src/services/notificationService');
const { startScheduler } = require('./src/services/scheduler');

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173' },
  });

  initChat(io);
  notifications.init();
  startScheduler();

  server.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
});