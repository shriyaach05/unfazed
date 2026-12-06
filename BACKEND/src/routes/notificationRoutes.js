const express = require('express');
const auth = require('../middleware/authMiddleware');
const Notification = require('../models/Notification');

const router = express.Router();

router.get('/me', auth, async (req, res, next) => {
  try {
    // body is left out on purpose: it can contain one-time links meant for the client
    const list = await Notification.find({ therapist: req.therapistId })
      .select('-body')
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('client', 'name');
    res.json(list);
  } catch (err) {
    next(err);
  }
});

module.exports = router;