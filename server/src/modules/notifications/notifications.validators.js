const { query, param } = require('express-validator');

exports.getNotificationsValidation = [
  query('cursor')
    .optional()
    .isString()
    .withMessage('Cursor must be a string'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50')
    .toInt(),
  query('unreadOnly')
    .optional()
    .isBoolean()
    .withMessage('unreadOnly must be a boolean')
    .toBoolean(),
  query('type')
    .optional()
    .isIn(['MESSAGE', 'OFFER', 'SALE', 'LISTING', 'TRANSACTION', 'ALERT', 'SYSTEM'])
    .withMessage('Invalid notification type'),
];

exports.markAsReadValidation = [
  param('id')
    .isString()
    .notEmpty()
    .withMessage('Notification ID is required'),
];