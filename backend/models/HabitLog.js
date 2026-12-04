const mongoose = require('mongoose');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const habitLogSchema = new mongoose.Schema(
  {
    habitId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Habit',
      required: [true, 'Habit ID is required'],
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    date: {
      type: String,
      required: [true, 'Completion date is required'],
      match: [DATE_REGEX, 'Date must be in YYYY-MM-DD format'],
    },
  },
  { timestamps: true }
);

// Prevent duplicate completion records for the same habit on the same day
habitLogSchema.index({ habitId: 1, date: 1 }, { unique: true });
habitLogSchema.index({ userId: 1, date: 1 });

module.exports = mongoose.model('HabitLog', habitLogSchema);
