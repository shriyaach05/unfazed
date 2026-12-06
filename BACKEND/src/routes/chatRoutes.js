const express = require('express');
const auth = require('../middleware/authMiddleware');
const { getMessages } = require('../controllers/chatController');

const router = express.Router();
router.get('/:clientId/messages', auth, getMessages);

module.exports = router;