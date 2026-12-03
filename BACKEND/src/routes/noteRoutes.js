const express = require('express');
const auth = require('../middleware/authMiddleware');
const c = require('../controllers/noteController');

const router = express.Router();

router.use(auth); // every note route is therapist-only
router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store'); // clinical data is never cached
  next();
});

router.get('/', c.listNotes);
router.post('/', c.createNote);
router.put('/:id', c.updateNote);
router.delete('/:id', c.deleteNote);

module.exports = router;