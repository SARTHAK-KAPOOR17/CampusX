const express = require('express');
const { authenticate, requireVerifiedStudent } = require('../../middleware/auth');
const { createRateLimiter } = require('../../middleware/security');
const validate = require('../../middleware/validator');
const asyncHandler = require('../../utils/asyncHandler');
const { successResponse } = require('../../utils/response');
const { suggestCategory } = require('./ai.service');
const { categorizeValidation } = require('./ai.validators');

const router = express.Router();

// Each call can cost money, so this is stricter than the other limiters.
const aiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 10,
  prefix: 'ai',
  message: 'Too many suggestions requested, please slow down.',
});

router.post(
  '/categorize',
  authenticate,
  requireVerifiedStudent,
  aiLimiter,
  validate(categorizeValidation),
  asyncHandler(async (req, res) => {
    const suggestion = await suggestCategory(req.body);
    return successResponse(res, { suggestion }, 'Suggestion retrieved');
  })
);

module.exports = router;
