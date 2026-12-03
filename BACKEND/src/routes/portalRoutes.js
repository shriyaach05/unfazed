const express = require('express');
const { getPortal } = require('../controllers/portalController');

const router = express.Router();

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
router.get('/:token', getPortal);

module.exports = router;