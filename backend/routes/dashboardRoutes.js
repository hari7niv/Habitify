const express = require('express');
const { requireAuth } = require('../middleware/authMiddleware');
const { getDashboardSummary } = require('../controllers/dashboardController');

const router = express.Router();

router.use(requireAuth);

router.get('/summary', getDashboardSummary);

module.exports = router;
