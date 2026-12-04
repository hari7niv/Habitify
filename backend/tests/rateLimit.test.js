const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { createAuthLimiter } = require('../middleware/rateLimitMiddleware');

describe('Auth Rate Limiter Tests', () => {
  const miniApp = express();
  miniApp.post('/login', createAuthLimiter(2), (_req, res) => {
    res.status(200).json({ ok: true });
  });

  const server = miniApp.listen(0);
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  after(() => {
    server.closeAllConnections();
    server.close();
  });

  it('returns 429 Too Many Requests after exceeding max attempts', async () => {
    const r1 = await fetch(`${baseUrl}/login`, { method: 'POST' });
    const r2 = await fetch(`${baseUrl}/login`, { method: 'POST' });
    const r3 = await fetch(`${baseUrl}/login`, { method: 'POST' });

    assert.equal(r1.status, 200);
    assert.equal(r2.status, 200);
    assert.equal(r3.status, 429);
    const body = await r3.json();
    assert.match(body.message, /Too many authentication attempts/i);
  });
});
