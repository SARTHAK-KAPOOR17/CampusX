const express = require('express');
const { authenticate, requireVerifiedStudent } = require('../../middleware/auth');
const { messageLimiter } = require('../../middleware/security');
const validate = require('../../middleware/validator');
const controller = require('./reports.controller');
const v = require('./reports.validators');

const router = express.Router();

// Verified students only, so a report always has an accountable author.
router.post('/', authenticate, requireVerifiedStudent, messageLimiter, validate(v.createReportValidation), controller.createReport);

module.exports = router;
