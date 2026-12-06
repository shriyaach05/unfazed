const express = require('express');
const auth = require('../middleware/authMiddleware');
const c = require('../controllers/subscriptionController');

const router = express.Router();

router.get('/tiers', c.listTiers);
router.get('/me', auth, c.getMine);
router.put('/me', auth, c.changeTier);

module.exports = router;