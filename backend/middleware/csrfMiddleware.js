const crypto = require('crypto');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function getCsrfCookieOptions() {
  return {
    httpOnly: false,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  };
}

/**
 * Generate and set a fresh csrfToken cookie (used on login/register to rotate tokens).
 */
function rotateCsrfCookie(res) {
  const token = crypto.randomBytes(32).toString('hex');
  res.cookie('csrfToken', token, getCsrfCookieOptions());
  return token;
}

/**
 * Ensure a readable csrfToken cookie exists for double-submit CSRF protection.
 */
function ensureCsrfCookie(req, res) {
  if (req.cookies?.csrfToken) {
    return req.cookies.csrfToken;
  }

  return rotateCsrfCookie(res);
}

/**
 * Clear the csrfToken cookie on logout using matching cookie attributes.
 */
function clearCsrfCookie(res) {
  res.clearCookie('csrfToken', getCsrfCookieOptions());
}

/**
 * Verify X-CSRF-Token header matches csrfToken cookie on state-changing requests
 * when an authenticated session cookie is present.
 */
function verifyCsrf(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  // Only enforce double-submit token when an auth cookie is present
  if (!req.cookies?.token) {
    return next();
  }

  const cookieToken = req.cookies?.csrfToken;
  const headerToken = req.get('x-csrf-token');

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return res.status(403).json({ message: 'Invalid or missing CSRF token' });
  }

  next();
}

module.exports = { ensureCsrfCookie, rotateCsrfCookie, clearCsrfCookie, verifyCsrf };
