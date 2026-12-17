const { body, param, query } = require('express-validator');

exports.startConversationValidation = [
  body('productId').isUUID().withMessage('A valid productId is required'),
];

exports.conversationIdValidation = [
  param('id').isUUID().withMessage('Invalid conversation id'),
];

exports.getMessagesValidation = [
  ...exports.conversationIdValidation,
  query('cursor').optional().isString().withMessage('Cursor must be a string'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50').toInt(),
];

exports.sendMessageValidation = [
  ...exports.conversationIdValidation,
  body('body')
    .isString()
    .withMessage('Message must be text')
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Message must be 1 to 2000 characters'),
];
