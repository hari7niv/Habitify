const mongoose = require('mongoose');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const habitSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Habit title is required'],
      trim: true,
      maxlength: [100, 'Habit title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    category: {
      type: String,
      trim: true,
      maxlength: [40, 'Category cannot exceed 40 characters'],
      default: 'General',
    },
    priority: {
      type: String,
      enum: {
        values: ['low', 'medium', 'high'],
        message: 'Priority must be low, medium, or high',
      },
      default: 'low',
    },
    startDate: {
      type: String,
      match: [DATE_REGEX, 'Start date must be in YYYY-MM-DD format'],
      default: () => new Date().toISOString().slice(0, 10),
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

habitSchema.index({ userId: 1, isArchived: 1, createdAt: -1 });

module.exports = mongoose.model('Habit', habitSchema);
