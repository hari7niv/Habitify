const { isValidDateString } = require('./validators');

/**
 * Return today's date in UTC as YYYY-MM-DD.
 */
function getUtcToday() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Resolve a client-supplied YYYY-MM-DD date (e.g. user's local "today"),
 * falling back to UTC today when omitted. Returns null if invalid.
 */
function resolveClientDate(rawDate) {
  if (rawDate === undefined || rawDate === '') {
    return getUtcToday();
  }
  return isValidDateString(rawDate) ? rawDate : null;
}

/**
 * Shift a YYYY-MM-DD string by `deltaDays` using UTC arithmetic (DST-safe).
 */
function addDays(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

/**
 * Return an array of `count` YYYY-MM-DD strings ending on `endDateStr`.
 */
function getLastNDates(endDateStr, count = 7) {
  const dates = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    dates.push(addDays(endDateStr, -i));
  }
  return dates;
}

/**
 * Compute currentStreak and bestStreak from a list of YYYY-MM-DD completion dates.
 * Current streak stays alive if completed today OR yesterday (until today ends).
 */
function calculateStreaks(dates, todayStr = getUtcToday()) {
  if (!Array.isArray(dates) || dates.length === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  const validDates = dates.filter((d) => isValidDateString(d));
  if (validDates.length === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  const uniqueSorted = [...new Set(validDates)].sort();
  const dateSet = new Set(uniqueSorted);

  let bestStreak = 1;
  let run = 1;
  for (let i = 1; i < uniqueSorted.length; i += 1) {
    if (uniqueSorted[i] === addDays(uniqueSorted[i - 1], 1)) {
      run += 1;
      if (run > bestStreak) bestStreak = run;
    } else {
      run = 1;
    }
  }

  let currentStreak = 0;
  let cursor = null;
  if (dateSet.has(todayStr)) {
    cursor = todayStr;
  } else if (dateSet.has(addDays(todayStr, -1))) {
    cursor = addDays(todayStr, -1);
  }

  while (cursor && dateSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDays(cursor, -1);
  }

  return { currentStreak, bestStreak };
}

module.exports = {
  getUtcToday,
  resolveClientDate,
  addDays,
  getLastNDates,
  calculateStreaks,
};
