const Habit = require('../models/Habit');
const HabitLog = require('../models/HabitLog');
const {
  calculateStreaks,
  getLastNDates,
  resolveClientDate,
} = require('../utils/streakCalculator');

/**
 * Return real-time dashboard metrics for the authenticated user.
 */
async function getDashboardSummary(req, res, next) {
  try {
    const today = resolveClientDate(req.query.today);
    if (!today) {
      return res.status(400).json({ message: 'today must be a valid YYYY-MM-DD date' });
    }

    const activeHabits = await Habit.find({
      userId: req.user.id,
      isArchived: false,
    }).lean();

    const totalActive = activeHabits.length;
    const habitIds = activeHabits.map((h) => h._id);
    const weekDates = getLastNDates(today, 7);
    const earliestWeekDate = weekDates[0];

    const logs = totalActive > 0
      ? await HabitLog.find({
          userId: req.user.id,
          habitId: { $in: habitIds },
          date: { $gte: earliestWeekDate, $lte: today },
        })
          .select('habitId date')
          .lean()
      : [];

    const logsByHabit = new Map();
    const countByDate = new Map();
    for (const log of logs) {
      const hKey = log.habitId.toString();
      if (!logsByHabit.has(hKey)) logsByHabit.set(hKey, []);
      logsByHabit.get(hKey).push(log.date);
      countByDate.set(log.date, (countByDate.get(log.date) || 0) + 1);
    }

    // Only fetch older logs for habits whose streak touches the start of the 7-day window
    const streakExtensionCandidates = activeHabits
      .filter((h) => (logsByHabit.get(h._id.toString()) || []).includes(earliestWeekDate))
      .map((h) => h._id);

    if (streakExtensionCandidates.length > 0) {
      const earlierLogs = await HabitLog.find({
        userId: req.user.id,
        habitId: { $in: streakExtensionCandidates },
        date: { $lt: earliestWeekDate },
      })
        .select('habitId date')
        .lean();

      for (const log of earlierLogs) {
        const hKey = log.habitId.toString();
        logsByHabit.get(hKey).push(log.date);
      }
    }

    const completedToday = countByDate.get(today) || 0;
    const remainingToday = Math.max(0, totalActive - completedToday);
    const completionRateToday = totalActive > 0
      ? Math.round((completedToday / totalActive) * 100)
      : 0;

    let longestCurrentStreak = 0;
    for (const habit of activeHabits) {
      const dates = logsByHabit.get(habit._id.toString()) || [];
      const { currentStreak } = calculateStreaks(dates, today);
      if (currentStreak > longestCurrentStreak) {
        longestCurrentStreak = currentStreak;
      }
    }

    const weeklyProgress = weekDates.map((date) => ({
      date: date.slice(5), // MM-DD for compact chart labels
      fullDate: date,
      completed: countByDate.get(date) || 0,
      total: totalActive,
    }));

    const priorityMap = { high: 0, medium: 0, low: 0 };
    for (const habit of activeHabits) {
      if (priorityMap[habit.priority] !== undefined) {
        priorityMap[habit.priority] += 1;
      }
    }
    const priorityCounts = ['high', 'medium', 'low'].map((name) => ({
      name,
      value: priorityMap[name],
    }));

    res.status(200).json({
      today,
      totalActive,
      completedToday,
      remainingToday,
      completionRateToday,
      longestCurrentStreak,
      weeklyProgress,
      priorityCounts,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getDashboardSummary };
