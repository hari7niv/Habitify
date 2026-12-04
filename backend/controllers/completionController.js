const Habit = require('../models/Habit');
const HabitLog = require('../models/HabitLog');
const { isValidDateString } = require('../utils/validators');
const { resolveClientDate } = require('../utils/streakCalculator');

/**
 * Idempotently mark a habit as completed on :date (YYYY-MM-DD).
 * Rejects future dates (relative to client-supplied local today or UTC fallback)
 * and archived habits. Enforces strict ownership via req.user.id.
 */
async function markHabitComplete(req, res, next) {
  try {
    const { id, date } = req.params;
    if (!isValidDateString(date)) {
      return res.status(400).json({ message: 'Date must be a valid YYYY-MM-DD date' });
    }

    const today = resolveClientDate(req.query.today ?? req.body?.today);
    if (!today) {
      return res.status(400).json({ message: 'today must be a valid YYYY-MM-DD date' });
    }

    if (date > today) {
      return res.status(400).json({ message: 'Cannot log completion for a future date' });
    }

    const habit = await Habit.findOne({ _id: id, userId: req.user.id });
    if (!habit) {
      return res.status(404).json({ message: 'Habit not found' });
    }

    if (habit.isArchived) {
      return res.status(400).json({ message: 'Cannot complete an archived habit' });
    }

    await HabitLog.findOneAndUpdate(
      { habitId: habit._id, userId: req.user.id, date },
      { $setOnInsert: { habitId: habit._id, userId: req.user.id, date } },
      { upsert: true, new: true }
    );

    res.status(200).json({ habitId: habit._id, date, completed: true });
  } catch (err) {
    next(err);
  }
}

/**
 * Idempotently remove a habit's completion record for :date (YYYY-MM-DD).
 * Enforces strict ownership via req.user.id.
 */
async function unmarkHabitComplete(req, res, next) {
  try {
    const { id, date } = req.params;
    if (!isValidDateString(date)) {
      return res.status(400).json({ message: 'Date must be a valid YYYY-MM-DD date' });
    }

    const habit = await Habit.findOne({ _id: id, userId: req.user.id });
    if (!habit) {
      return res.status(404).json({ message: 'Habit not found' });
    }

    await HabitLog.deleteOne({
      habitId: habit._id,
      userId: req.user.id,
      date,
    });

    res.status(200).json({ habitId: habit._id, date, completed: false });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  markHabitComplete,
  unmarkHabitComplete,
};
