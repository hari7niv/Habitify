const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { calculateStreaks, addDays, getLastNDates, resolveClientDate, getUtcToday } = require('../utils/streakCalculator');

describe('Streak Calculator Unit Tests', () => {
  it('returns 0 streaks for empty or invalid input', () => {
    assert.deepEqual(calculateStreaks([], '2026-11-27'), { currentStreak: 0, bestStreak: 0 });
    assert.deepEqual(calculateStreaks(['bad-date'], '2026-11-27'), { currentStreak: 0, bestStreak: 0 });
  });

  it('calculates current and best streak when completed today', () => {
    const dates = ['2026-11-25', '2026-11-26', '2026-11-27'];
    assert.deepEqual(calculateStreaks(dates, '2026-11-27'), {
      currentStreak: 3,
      bestStreak: 3,
    });
  });

  it('keeps current streak alive if completed yesterday (before today is checked)', () => {
    const dates = ['2026-11-24', '2026-11-25', '2026-11-26'];
    assert.deepEqual(calculateStreaks(dates, '2026-11-27'), {
      currentStreak: 3,
      bestStreak: 3,
    });
  });

  it('resets current streak to 0 after a missed day while preserving bestStreak', () => {
    const dates = ['2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-25'];
    assert.deepEqual(calculateStreaks(dates, '2026-11-27'), {
      currentStreak: 0,
      bestStreak: 4,
    });
  });

  it('deduplicates repeated dates and shifts dates safely across month boundaries', () => {
    assert.equal(addDays('2026-03-01', -1), '2026-02-28');
    assert.equal(getLastNDates('2026-11-27', 3).length, 3);
    assert.deepEqual(
      calculateStreaks(['2026-11-26', '2026-11-26', '2026-11-27'], '2026-11-27'),
      { currentStreak: 2, bestStreak: 2 }
    );
  });

  it('resolveClientDate prefers valid client date, falls back to UTC today, and rejects invalid', () => {
    assert.equal(resolveClientDate('2026-11-27'), '2026-11-27');
    assert.equal(resolveClientDate(undefined), getUtcToday());
    assert.equal(resolveClientDate(''), getUtcToday());
    assert.equal(resolveClientDate('2026-02-30'), null);
    assert.equal(resolveClientDate('not-a-date'), null);
  });
});
