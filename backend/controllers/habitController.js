const Habit = require('../models/Habit');
const HabitLog = require('../models/HabitLog');
const { validateHabitPayload } = require('../utils/validators');
const { calculateStreaks, resolveClientDate } = require('../utils/streakCalculator');

/**
 * Fetch active or archived habits for the authenticated user,
 * enriched with completion state for `date` and streak counts.
 */
async function getHabits(req, res, next) {
  try {
    const showArchived = req.query.archived === 'true';
    const targetDate = resolveClientDate(req.query.date ?? req.query.today);
    if (!targetDate) {
      return res.status(400).json({ message: 'Invalid date format; use YYYY-MM-DD' });
    }

    const habits = await Habit.find({
      userId: req.user.id,
      isArchived: showArchived,
    })
      .sort({ createdAt: -1 })
      .lean();

    if (habits.length === 0) {
      return res.status(200).json([]);
    }

    const habitIds = habits.map((h) => h._id);
    const logs = await HabitLog.find({
      userId: req.user.id,
      habitId: { $in: habitIds },
    })
      .select('habitId date')
      .lean();

    const logsByHabit = new Map();
    for (const log of logs) {
      const key = log.habitId.toString();
      if (!logsByHabit.has(key)) logsByHabit.set(key, []);
      logsByHabit.get(key).push(log.date);
    }

    const enriched = habits.map((habit) => {
      const dates = logsByHabit.get(habit._id.toString()) || [];
      const { currentStreak, bestStreak } = calculateStreaks(dates, targetDate);
      return {
        ...habit,
        completedOnDate: dates.includes(targetDate),
        currentStreak,
        bestStreak,
      };
    });

    res.status(200).json(enriched);
  } catch (err) {
    next(err);
  }
}

/**
 * Create a new daily habit owned by the authenticated user.
 */
async function createHabit(req, res, next) {
  try {
    const { errors, data } = validateHabitPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ message: errors.join(', ') });
    }

    const created = await Habit.create({
      userId: req.user.id,
      ...data,
    });

    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
}

/**
 * Update a habit's details or archive state (strictly scoped to req.user.id).
 */
async function updateHabit(req, res, next) {
  try {
    const { errors, data } = validateHabitPayload(req.body, { isUpdate: true });
    if (errors.length > 0) {
      return res.status(400).json({ message: errors.join(', ') });
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ message: 'No valid fields provided to update' });
    }

    const updated = await Habit.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: data },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Habit not found' });
    }

    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
}

/**
 * Permanently delete a habit and cascade-delete all of its completion logs.
 */
async function deleteHabit(req, res, next) {
  try {
    const deleted = await Habit.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Habit not found' });
    }

    await HabitLog.deleteMany({
      habitId: deleted._id,
      userId: req.user.id,
    });

    res.status(200).json({ message: 'Deleted successfully' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getHabits,
  createHabit,
  updateHabit,
  deleteHabit,
};
