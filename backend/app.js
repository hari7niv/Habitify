const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const authRoutes = require('./routes/authRoutes');
const habitRoutes = require('./routes/habitRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const { verifyCsrf } = require('./middleware/csrfMiddleware');
const { securityHeaders } = require('./middleware/securityHeaders');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// Trust the first reverse proxy (Render) for rate limiting and HTTPS cookies
app.set('trust proxy', 1);

app.use(securityHeaders);

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());
app.use(verifyCsrf);

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/habits', habitRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
