const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../app');

describe('Express App Smoke Tests', () => {
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  after(() => {
    server.closeAllConnections();
    server.close();
  });

  it('GET /api/health returns 200 ok', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.deepEqual(data, { status: 'ok' });
  });

  it('GET /api/unknown-route returns 404 JSON', async () => {
    const res = await fetch(`${baseUrl}/api/unknown-route`);
    const data = await res.json();
    assert.equal(res.status, 404);
    assert.match(data.message, /Not Found/);
  });

  it('sets security headers and gates HSTS on NODE_ENV=production', async () => {
    const prevEnv = process.env.NODE_ENV;
    try {
      process.env.NODE_ENV = 'development';
      const devRes = await fetch(`${baseUrl}/api/health`);
      assert.equal(devRes.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(devRes.headers.get('x-frame-options'), 'DENY');
      assert.equal(devRes.headers.get('strict-transport-security'), null);

      process.env.NODE_ENV = 'production';
      const prodRes = await fetch(`${baseUrl}/api/health`);
      assert.equal(prodRes.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(prodRes.headers.get('x-frame-options'), 'DENY');
      assert.match(prodRes.headers.get('strict-transport-security'), /max-age=31536000/);
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });
});
