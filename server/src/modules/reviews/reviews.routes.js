const express = require('express');
const { authenticate, requireVerifiedStudent } = require('../../middleware/auth');
const { messageLimiter } = require('../../middleware/security');
const validate = require('../../middleware/validator');
const controller = require('./reviews.controller');
const v = require('./reviews.validators');

const router = express.Router();

// Public: anyone can read the reviews on a profile.
router.get('/', validate(v.listReviewsValidation), controller.listReviews);

// Only verified students can review (Constraints.md)
router.get('/sale', authenticate, requireVerifiedStudent, validate(v.saleStatusValidation), controller.saleStatus);
router.post('/', authenticate, requireVerifiedStudent, messageLimiter, validate(v.createReviewValidation), controller.createReview);

module.exports = router;
