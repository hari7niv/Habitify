const express = require('express');
const { requireAuth } = require('../middleware/authMiddleware');
const { validateObjectId } = require('../middleware/validateObjectId');
const {
  getHabits,
  createHabit,
  updateHabit,
  deleteHabit,
} = require('../controllers/habitController');
const {
  markHabitComplete,
  unmarkHabitComplete,
} = require('../controllers/completionController');

const router = express.Router();

router.use(requireAuth);

router.get('/', getHabits);
router.post('/', createHabit);
router.patch('/:id', validateObjectId('id'), updateHabit);
router.delete('/:id', validateObjectId('id'), deleteHabit);
router.put('/:id/completions/:date', validateObjectId('id'), markHabitComplete);
router.delete('/:id/completions/:date', validateObjectId('id'), unmarkHabitComplete);

module.exports = router;
