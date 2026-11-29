const express = require('express');
const auth = require('../middleware/authMiddleware');
const c = require('../controllers/clientController');

const router = express.Router();

// public (token link), must come before /:id
router.get('/intake/:token', c.getIntakeForm);
router.post('/intake/:token', c.submitIntake);

// therapist only
router.get('/', auth, c.listClients);
router.post('/', auth, c.createClient);
router.get('/:id', auth, c.getClient);
router.patch('/:id', auth, c.updateClient);

module.exports = router;