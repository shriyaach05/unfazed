const express = require('express');
const auth = require('../middleware/authMiddleware');
const c = require('../controllers/schedulingController');

const router = express.Router();

router.get('/availability/me', auth, c.getMyAvailability);
router.put('/availability/me', auth, c.updateMyAvailability);
router.get('/sessions/me', auth, c.getMySessions);
router.get('/sessions/pending-outcome', auth, c.pendingOutcome);
router.patch('/sessions/:id/outcome', auth, c.setOutcome);

router.get('/:slug/slots', c.getSlots);
router.post('/:slug/book', c.bookSlot);

module.exports = router;