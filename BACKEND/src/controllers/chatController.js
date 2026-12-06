const mongoose = require('mongoose');
const Client = require('../models/Client');
const Message = require('../models/Message');
const toMessage = require('../utils/toMessage');

exports.getMessages = async (req, res, next) => {
  try {
    const { clientId } = req.params;
    if (!mongoose.isValidObjectId(clientId) || !(await Client.exists({ _id: clientId, therapist: req.therapistId })))
      return res.status(404).json({ message: 'Client not found' });

    const msgs = await Message.find({ client: clientId }).sort({ createdAt: -1 }).limit(100);
    res.json(msgs.reverse().map(toMessage));
  } catch (err) {
    next(err);
  }
};