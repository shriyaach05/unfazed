const express = require('express');
const auth = require('../middleware/authMiddleware');
const { overview } = require('../controllers/analyticsController');

const router = express.Router();
router.get('/overview', auth, overview);

module.exports = router;