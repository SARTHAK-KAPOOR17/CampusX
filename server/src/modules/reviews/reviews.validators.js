const { body, query } = require('express-validator');

exports.createReviewValidation = [
  body('productId').isUUID().withMessage('A valid productId is required'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be a whole number from 1 to 5').toInt(),
  body('comment')
    .optional({ nullable: true })
    .isString()
    .withMessage('Comment must be text')
    .trim()
    .isLength({ max: 500 })
    .withMessage('Comment must be at most 500 characters'),
];

exports.saleStatusValidation = [query('productId').isUUID().withMessage('A valid productId is required')];

exports.listReviewsValidation = [
  query('userId').isUUID().withMessage('A valid userId is required'),
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer').toInt(),
  query('limit').optional().isInt({ min: 1, max: 20 }).withMessage('limit must be between 1 and 20').toInt(),
];
