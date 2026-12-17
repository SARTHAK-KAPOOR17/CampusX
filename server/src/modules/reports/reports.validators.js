const { body, query } = require('express-validator');

const REASONS = ['SPAM', 'PROHIBITED_ITEM', 'SCAM', 'HARASSMENT', 'OTHER'];
const STATUSES = ['OPEN', 'RESOLVED', 'DISMISSED'];

exports.createReportValidation = [
  body('targetType').isIn(['LISTING', 'USER']).withMessage('targetType must be LISTING or USER'),
  body('targetId').isUUID().withMessage('A valid targetId is required'),
  body('reason').isIn(REASONS).withMessage(`reason must be one of ${REASONS.join(', ')}`),
  body('details')
    .optional({ nullable: true })
    .isString()
    .withMessage('Details must be text')
    .trim()
    .isLength({ max: 500 })
    .withMessage('Details must be at most 500 characters'),
];

exports.listReportsValidation = [
  query('status').optional().isIn(STATUSES).withMessage(`status must be one of ${STATUSES.join(', ')}`),
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer').toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100').toInt(),
];
