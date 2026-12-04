const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { startTestDb } = require('./testDb');

process.env.JWT_SECRET = 'test-secret-for-habits-tests';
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

describe('Habit CRUD, Validation, Archive & Cascade Delete Tests', () => {
  let dbHandle;
  let server;
  let baseUrl;
  let authHeaders;
  let userId;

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
    const data = await res.json();
    userId = data.userId;
    const cookies = parseCookies(res);
    authHeaders = {
      'Content-Type': 'application/json',
      Cookie: `token=${cookies.token}; csrfToken=${cookies.csrfToken}`,
      'X-CSRF-Token': cookies.csrfToken,
    };
  });

  it('rejects invalid habit payloads and malformed ObjectIds with 400', async () => {
    const missingTitle = await fetch(`${baseUrl}/api/habits`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ priority: 'high' }),
    });
    assert.equal(missingTitle.status, 400);

    const badDate = await fetch(`${baseUrl}/api/habits`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ title: 'Run', startDate: '2026-02-30' }),
    });
    assert.equal(badDate.status, 400);

    const badId = await fetch(`${baseUrl}/api/habits/not-an-id`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ title: 'Updated' }),
    });
    assert.equal(badId.status, 400);
  });

  it('creates, edits, archives, and filters active vs archived habits', async () => {
    const createRes = await fetch(`${baseUrl}/api/habits`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        title: 'Read 20 pages',
        category: 'Learning',
        priority: 'medium',
        startDate: '2026-11-27',
      }),
    });
    const created = await createRes.json();
    assert.equal(createRes.status, 201);
    assert.equal(created.title, 'Read 20 pages');
    assert.equal(created.category, 'Learning');

    // Edit title and archive
    const patchRes = await fetch(`${baseUrl}/api/habits/${created._id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ title: 'Read 30 pages', isArchived: true }),
    });
    const patched = await patchRes.json();
    assert.equal(patchRes.status, 200);
    assert.equal(patched.title, 'Read 30 pages');
    assert.equal(patched.isArchived, true);

    // Active list is now empty; archived list has the habit
    const activeRes = await fetch(`${baseUrl}/api/habits`, { headers: authHeaders });
    assert.deepEqual(await activeRes.json(), []);

    const archivedRes = await fetch(`${baseUrl}/api/habits?archived=true`, { headers: authHeaders });
    const archivedList = await archivedRes.json();
    assert.equal(archivedList.length, 1);
    assert.equal(archivedList[0]._id, created._id);
  });

  it('cascade deletes HabitLog records when a habit is deleted', async () => {
    const h1Res = await fetch(`${baseUrl}/api/habits`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ title: 'Habit 1' }),
    });
    const h1 = await h1Res.json();

    const h2Res = await fetch(`${baseUrl}/api/habits`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ title: 'Habit 2' }),
    });
    const h2 = await h2Res.json();

    await HabitLog.create([
      { habitId: h1._id, userId, date: '2026-11-26' },
      { habitId: h1._id, userId, date: '2026-11-27' },
      { habitId: h2._id, userId, date: '2026-11-27' },
    ]);

    const delRes = await fetch(`${baseUrl}/api/habits/${h1._id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(delRes.status, 200);

    const h1Logs = await HabitLog.find({ habitId: h1._id });
    const h2Logs = await HabitLog.find({ habitId: h2._id });
    assert.equal(h1Logs.length, 0);
    assert.equal(h2Logs.length, 1);
  });
});
