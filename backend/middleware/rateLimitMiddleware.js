const rateLimit = require('express-rate-limit');

/**
 * Create a rate limiter for authentication endpoints (login/register).
 */
function createAuthLimiter(max = Number(process.env.AUTH_RATE_LIMIT_MAX || 20)) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many authentication attempts, please try again later.' },
  });
}

const authLimiter = createAuthLimiter();

module.exports = { createAuthLimiter, authLimiter };
