const express = require('express');
const auth = require('../middleware/authMiddleware');
const c = require('../controllers/paymentController');

const router = express.Router();

router.get('/me', auth, c.myPayments);
router.get('/packages/me', auth, c.myPackages);
router.post('/packages', auth, c.createPackage);
router.delete('/packages/:id', auth, c.deletePackage);
router.get('/invoice/:id', auth, c.invoiceForTherapist);

router.get('/invoice-public/:token', c.invoiceByToken);
router.post('/verify', c.verifyPayment);
router.get('/:slug/pricing', c.publicPricing);

module.exports = router;