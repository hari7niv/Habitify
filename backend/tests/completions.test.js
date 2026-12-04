const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { startTestDb } = require('./testDb');

process.env.JWT_SECRET = 'test-secret-for-completions-tests';
process.env.JWT_EXPIRES_IN = '1d';

const app = require('../app');
const User = require('../models/User');
const Habit = require('../models/Habit');
const HabitLog = require('../models/HabitLog');

function parseCookies(res) {
  const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  const map = {};
  for (const raw of setCookies) {
    const [pair] = raw.split(';');
    const eqIdx = pair.indexOf('=');
    if (eqIdx > 0) {
      map[pair.slice(0, eqIdx).trim()] = pair.slice(eqIdx + 1).trim();
    }
  }
  return map;
}

describe('Daily Completions & Dashboard Summary Integration Tests', () => {
  let dbHandle;
  let server;
  let baseUrl;
  let authHeaders;

  before(async () => {
    dbHandle = await startTestDb();
    server = app.listen(0);
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    server.closeAllConnections();
    server.close();
    if (dbHandle) await dbHandle.cleanup();
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await Habit.deleteMany({});
    await HabitLog.deleteMany({});

    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'shailesh', password: 'password123' }),
    });
    const cookies = parseCookies(res);
    authHeaders = {
      'Content-Type': 'application/json',
      Cookie: `token=${cookies.token}; csrfToken=${cookies.csrfToken}`,
      'X-CSRF-Token': cookies.csrfToken,
    };
  });

  it('PUT and DELETE /api/habits/:id/completions/:date are idempotent and update dashboard summary', async () => {
    const createRes = await fetch(`${baseUrl}/api/habits`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ title: 'Exercise', priority: 'high' }),
    });
    const habit = await createRes.json();

    // Mark complete for 2026-11-26 and 2026-11-27
    const put1 = await fetch(`${baseUrl}/api/habits/${habit._id}/completions/2026-11-26?today=2026-11-27`, {
      method: 'PUT',
      headers: authHeaders,
    });
    assert.equal(put1.status, 200);

    // Calling PUT twice for same date is idempotent
    const put2 = await fetch(`${baseUrl}/api/habits/${habit._id}/completions/2026-11-27?today=2026-11-27`, {
      method: 'PUT',
      headers: authHeaders,
    });
    const put2Dup = await fetch(`${baseUrl}/api/habits/${habit._id}/completions/2026-11-27?today=2026-11-27`, {
      method: 'PUT',
      headers: authHeaders,
    });
    assert.equal(put2.status, 200);
    assert.equal(put2Dup.status, 200);
    assert.equal(await HabitLog.countDocuments({ habitId: habit._id }), 2);

    // Dashboard summary reflects 1 completed today, 100%, streak 2
    const dashRes = await fetch(`${baseUrl}/api/dashboard/summary?today=2026-11-27`, {
      headers: authHeaders,
    });
    const dash = await dashRes.json();
    assert.equal(dashRes.status, 200);
    assert.equal(dash.completedToday, 1);
    assert.equal(dash.remainingToday, 0);
    assert.equal(dash.completionRateToday, 100);
    assert.equal(dash.longestCurrentStreak, 2);

    // Unmark 2026-11-27
    const delRes = await fetch(`${baseUrl}/api/habits/${habit._id}/completions/2026-11-27`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(delRes.status, 200);

    const listRes = await fetch(`${baseUrl}/api/habits?date=2026-11-27`, { headers: authHeaders });
    const list = await listRes.json();
    assert.equal(list[0].completedOnDate, false);
    assert.equal(list[0].currentStreak, 1);
  });

  it('rejects future completion dates and archived habits with 400', async () => {
    const createRes = await fetch(`${baseUrl}/api/habits`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ title: 'Journal' }),
    });
    const habit = await createRes.json();

    const futureRes = await fetch(`${baseUrl}/api/habits/${habit._id}/completions/2026-11-28?today=2026-11-27`, {
      method: 'PUT',
      headers: authHeaders,
    });
    assert.equal(futureRes.status, 400);

    await fetch(`${baseUrl}/api/habits/${habit._id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ isArchived: true }),
    });

    const archivedRes = await fetch(`${baseUrl}/api/habits/${habit._id}/completions/2026-11-27?today=2026-11-27`, {
      method: 'PUT',
      headers: authHeaders,
    });
    assert.equal(archivedRes.status, 400);
  });

  it('respects explicit client local today across UTC boundaries', async () => {
    const createRes = await fetch(`${baseUrl}/api/habits`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ title: 'Hydrate' }),
    });
    const habit = await createRes.json();

    // Client in a positive timezone where local date is 2099-01-02
    const localTodayRes = await fetch(
      `${baseUrl}/api/habits/${habit._id}/completions/2099-01-02?today=2099-01-02`,
      { method: 'PUT', headers: authHeaders }
    );
    assert.equal(localTodayRes.status, 200);

    // Date beyond client local today is rejected
    const localFutureRes = await fetch(
      `${baseUrl}/api/habits/${habit._id}/completions/2099-01-03?today=2099-01-02`,
      { method: 'PUT', headers: authHeaders }
    );
    assert.equal(localFutureRes.status, 400);
  });

  it('returns zeroed dashboard summary for user with no habits', async () => {
    const dashRes = await fetch(`${baseUrl}/api/dashboard/summary?today=2026-11-27`, {
      headers: authHeaders,
    });
    const dash = await dashRes.json();
    assert.equal(dashRes.status, 200);
    assert.equal(dash.totalActive, 0);
    assert.equal(dash.completedToday, 0);
    assert.equal(dash.remainingToday, 0);
    assert.equal(dash.completionRateToday, 0);
    assert.equal(dash.longestCurrentStreak, 0);
    assert.equal(dash.weeklyProgress.length, 7);
    assert.ok(dash.weeklyProgress.every((d) => d.completed === 0));
  });

  it('restricts dashboard 7-day chart to window while preserving >7 day streaks and user isolation', async () => {
    const createRes = await fetch(`${baseUrl}/api/habits`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ title: 'Meditate' }),
    });
    const habit = await createRes.json();

    // 9-day consecutive streak ending 2026-11-27 (includes 2026-11-19 and 2026-11-20 outside 7-day window)
    const streakDates = [
      '2026-11-19', '2026-11-20', '2026-11-21', '2026-11-22',
      '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27',
    ];
    for (const d of streakDates) {
      await fetch(`${baseUrl}/api/habits/${habit._id}/completions/${d}?today=2026-11-27`, {
        method: 'PUT',
        headers: authHeaders,
      });
    }

    // Another user logs completions that must not affect this user's dashboard
    const otherRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'otheruser', password: 'password123' }),
    });
    const otherCookies = parseCookies(otherRes);
    const otherHeaders = {
      'Content-Type': 'application/json',
      Cookie: `token=${otherCookies.token}; csrfToken=${otherCookies.csrfToken}`,
      'X-CSRF-Token': otherCookies.csrfToken,
    };
    const otherHabitRes = await fetch(`${baseUrl}/api/habits`, {
      method: 'POST',
      headers: otherHeaders,
      body: JSON.stringify({ title: 'Other habit' }),
    });
    const otherHabit = await otherHabitRes.json();
    await fetch(`${baseUrl}/api/habits/${otherHabit._id}/completions/2026-11-27?today=2026-11-27`, {
      method: 'PUT',
      headers: otherHeaders,
    });

    const dashRes = await fetch(`${baseUrl}/api/dashboard/summary?today=2026-11-27`, {
      headers: authHeaders,
    });
    const dash = await dashRes.json();
    assert.equal(dashRes.status, 200);
    assert.equal(dash.totalActive, 1);
    assert.equal(dash.completedToday, 1);
    assert.equal(dash.longestCurrentStreak, 9);
    assert.equal(dash.weeklyProgress.length, 7);
    assert.equal(dash.weeklyProgress[0].fullDate, '2026-11-21');
    assert.equal(dash.weeklyProgress[6].fullDate, '2026-11-27');
    assert.ok(dash.weeklyProgress.every((d) => d.completed === 1));
  });
});
