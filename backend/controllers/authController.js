const jwt = require('jsonwebtoken');
const User = require('../models/User');
const {
  ensureCsrfCookie,
  rotateCsrfCookie,
  clearCsrfCookie,
} = require('../middleware/csrfMiddleware');

const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function getAuthCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  };
}

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function setAuthCookies(_req, res, user) {
  const token = signToken(user);
  res.cookie('token', token, {
    ...getAuthCookieOptions(),
    maxAge: COOKIE_MAX_AGE_MS,
  });
  // Always rotate CSRF token on authentication state changes
  rotateCsrfCookie(res);
}

async function register(req, res, next) {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password required' });
    }

    const user = await User.create({ username, password });
    setAuthCookies(req, res, user);

    res.status(201).json({
      userId: user._id,
      username: user.username,
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password required' });
    }

    const user = await User.findOne({ username: username.trim() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    setAuthCookies(req, res, user);

    res.status(200).json({
      message: 'Login successful',
      userId: user._id,
      username: user.username,
    });
  } catch (err) {
    next(err);
  }
}

function logout(_req, res) {
  res.clearCookie('token', getAuthCookieOptions());
  clearCsrfCookie(res);
  res.status(200).json({ message: 'Logged out' });
}

function me(req, res) {
  ensureCsrfCookie(req, res);
  res.status(200).json({
    userId: req.user.id,
    username: req.user.username,
  });
}

module.exports = { register, login, logout, me };
