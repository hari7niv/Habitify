const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const VALID_PRIORITIES = new Set(['low', 'medium', 'high']);

/**
 * Check that a string is YYYY-MM-DD and represents a real calendar date.
 */
function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Validate and whitelist habit fields for create or partial update.
 */
function validateHabitPayload(body = {}, { isUpdate = false } = {}) {
  const errors = [];
  const data = {};

  const rawTitle = body.title !== undefined ? body.title : body.habit;
  if (!isUpdate || rawTitle !== undefined) {
    if (typeof rawTitle !== 'string' || !rawTitle.trim()) {
      errors.push('Habit title is required');
    } else if (rawTitle.trim().length > 100) {
      errors.push('Habit title cannot exceed 100 characters');
    } else {
      data.title = rawTitle.trim();
    }
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string') {
      errors.push('Description must be a string');
    } else if (body.description.trim().length > 500) {
      errors.push('Description cannot exceed 500 characters');
    } else {
      data.description = body.description.trim();
    }
  }

  if (body.category !== undefined) {
    if (typeof body.category !== 'string' || !body.category.trim()) {
      errors.push('Category must be a non-empty string');
    } else if (body.category.trim().length > 40) {
      errors.push('Category cannot exceed 40 characters');
    } else {
      data.category = body.category.trim();
    }
  }

  if (body.priority !== undefined) {
    if (!VALID_PRIORITIES.has(body.priority)) {
      errors.push('Priority must be low, medium, or high');
    } else {
      data.priority = body.priority;
    }
  }

  if (body.startDate !== undefined && body.startDate !== '') {
    if (!isValidDateString(body.startDate)) {
      errors.push('Start date must be a valid YYYY-MM-DD date');
    } else {
      data.startDate = body.startDate;
    }
  }

  if (isUpdate && body.isArchived !== undefined) {
    if (typeof body.isArchived !== 'boolean') {
      errors.push('isArchived must be a boolean');
    } else {
      data.isArchived = body.isArchived;
    }
  }

  return { errors, data };
}

module.exports = { isValidDateString, validateHabitPayload };
