const express = require('express');
const { authenticate } = require('../../middleware/auth');
const dashboardController = require('./dashboard.controller');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

router.get('/summary', dashboardController.getDashboardSummary);

module.exports = router;