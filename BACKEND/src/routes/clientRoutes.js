const express = require('express');
const auth = require('../middleware/authMiddleware');
const c = require('../controllers/clientController');
const router = express.Router();
const { requireFeature } = require('../middleware/entitlementMiddleware');

// public (token link), must come before /:id
router.get('/intake/:token', c.getIntakeForm);
router.post('/intake/:token', c.submitIntake);

// therapist only
router.get('/', auth, c.listClients);
router.post('/', auth, requireFeature('activeClients'), c.createClient);
router.get('/:id', auth, c.getClient);
router.patch('/:id', auth, c.updateClient);
router.post('/:id/portal-link', auth, c.createPortalLink);
router.delete('/:id/portal-link', auth, c.revokePortalLink);

module.exports = router;