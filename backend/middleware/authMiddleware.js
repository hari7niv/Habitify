const jwt = require('jsonwebtoken');

/**
 * Verify the HttpOnly JWT cookie and attach req.user = { id, username }.
 */
function requireAuth(req, res, next) {
  const token = req.cookies?.token;
  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).json({ message: 'JWT_SECRET is not configured' });
    }

    const decoded = jwt.verify(token, secret);
    req.user = { id: decoded.sub, username: decoded.username };
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired session' });
  }
}

module.exports = { requireAuth };
