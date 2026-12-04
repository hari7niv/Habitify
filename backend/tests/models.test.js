const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const User = require('../models/User');
const Habit = require('../models/Habit');
const HabitLog = require('../models/HabitLog');

describe('Mongoose Schema Validation Tests', () => {
  const sampleUserId = new mongoose.Types.ObjectId();
  const sampleHabitId = new mongoose.Types.ObjectId();

  it('User schema validates valid user and hides password by default', () => {
    const user = new User({ username: 'shailesh', password: 'secret123' });
    const err = user.validateSync();
    assert.equal(err, undefined);
    assert.equal(User.schema.path('password').options.select, false);
  });

  it('User schema rejects short username and short password', () => {
    const user = new User({ username: 'ab', password: '123' });
    const err = user.validateSync();
    assert.ok(err.errors.username);
    assert.ok(err.errors.password);
  });

  it('Habit schema validates valid daily habit', () => {
    const habit = new Habit({
      userId: sampleUserId,
      title: 'Read 20 pages',
      priority: 'high',
      startDate: '2026-11-27',
    });
    const err = habit.validateSync();
    assert.equal(err, undefined);
    assert.equal(habit.isArchived, false);
    assert.equal(habit.category, 'General');
  });

  it('Habit schema rejects missing userId, invalid priority, and bad startDate', () => {
    const habit = new Habit({
      title: 'Meditate',
      priority: 'urgent',
      startDate: '27-11-2026',
    });
    const err = habit.validateSync();
    assert.ok(err.errors.userId);
    assert.ok(err.errors.priority);
    assert.ok(err.errors.startDate);
  });

  it('HabitLog schema enforces YYYY-MM-DD format and unique (habitId, date) index', () => {
    const validLog = new HabitLog({
      habitId: sampleHabitId,
      userId: sampleUserId,
      date: '2026-11-27',
    });
    assert.equal(validLog.validateSync(), undefined);

    const badLog = new HabitLog({
      habitId: sampleHabitId,
      userId: sampleUserId,
      date: '2026/11/27',
    });
    assert.ok(badLog.validateSync().errors.date);

    const indexes = HabitLog.schema.indexes();
    const hasUniqueHabitDate = indexes.some(
      ([fields, opts]) => fields.habitId === 1 && fields.date === 1 && opts.unique === true
    );
    assert.equal(hasUniqueHabitDate, true);
  });
});
