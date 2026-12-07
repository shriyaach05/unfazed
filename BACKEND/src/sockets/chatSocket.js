const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Client = require('../models/Client');
const Message = require('../models/Message');
const toMessage = require('../utils/toMessage');

const room = (clientId) => `chat:${clientId}`;

module.exports = function initChat(io) {
  // Every connection is authenticated BEFORE it can do anything
  io.use(async (socket, next) => {
    try {
      const { role, token } = socket.handshake.auth || {};

      if (role === 'therapist') {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.data = { role: 'therapist', therapistId: String(decoded.id) };
        return next();
      }

      if (role === 'client' && typeof token === 'string' && /^[a-f0-9]{48}$/.test(token)) {
        const client = await Client.findOne({ portalToken: token }).select('therapist status');
        if (client && client.status !== 'archived') {
          socket.data = { role: 'client', therapistId: String(client.therapist), clientId: String(client._id) };
          return next();
        }
      }
      next(new Error('unauthorized'));
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const me = socket.data;
    if (me.role === 'client') socket.join(room(me.clientId)); // clients can only ever be in their own room

    // Which conversation is this event about? Clients: always their own. Therapists: only their own clients.
    async function conversationId(clientId) {
      if (me.role === 'client') return me.clientId;
      if (!mongoose.isValidObjectId(clientId)) return null;
      return (await Client.exists({ _id: clientId, therapist: me.therapistId })) ? String(clientId) : null;
    }

    socket.on('join', async ({ clientId } = {}, ack) => {
      try {
        const id = await conversationId(clientId);
        if (!id) return ack?.({ ok: false });
        socket.join(room(id));
        ack?.({ ok: true });
      } catch {
        ack?.({ ok: false });
      }
    });

    const recentSends = []; // simple flood control: max 10 messages per 10 seconds
    socket.on('message:send', async ({ clientId, body } = {}, ack) => {
      try {
        const now = Date.now();
        while (recentSends.length && now - recentSends[0] > 10000) recentSends.shift();
        if (recentSends.length >= 10) return ack?.({ ok: false, error: 'You are sending messages too fast' });
        recentSends.push(now);

        const text = typeof body === 'string' ? body.trim() : '';
        if (!text || text.length > 2000) return ack?.({ ok: false, error: 'Messages must be 1 to 2000 characters' });

        const id = await conversationId(clientId);
        if (!id) return ack?.({ ok: false, error: 'Conversation not found' });

        // the sender role comes from the authenticated socket, never from the message
        const msg = await Message.create({ therapist: me.therapistId, client: id, sender: me.role, body: text });
        io.to(room(id)).emit('message:new', toMessage(msg));
        ack?.({ ok: true });
      } catch {
        ack?.({ ok: false, error: 'Could not send' });
      }
    });

    socket.on('typing', async ({ clientId, isTyping } = {}) => {
      try {
        const id = await conversationId(clientId);
        if (id) socket.to(room(id)).emit('typing', { sender: me.role, isTyping: !!isTyping });
      } catch {
        /* typing indicators are best-effort */
      }
    });

    socket.on('messages:read', async ({ clientId } = {}) => {
      try {
        const id = await conversationId(clientId);
        if (!id) return;
        const other = me.role === 'therapist' ? 'client' : 'therapist';
        const at = new Date();
        const result = await Message.updateMany({ client: id, sender: other, readAt: null }, { $set: { readAt: at } });
        if (result.modifiedCount) socket.to(room(id)).emit('messages:read', { by: me.role, at });
      } catch (err) {
        console.error('messages:read failed:', err.message);
      }
    });
  });
};