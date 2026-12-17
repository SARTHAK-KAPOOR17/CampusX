const { body } = require('express-validator');

exports.categorizeValidation = [
  body('title').isString().trim().isLength({ min: 1, max: 120 }).withMessage('Title must be 1 to 120 characters'),
  body('description')
    .optional({ nullable: true })
    .isString()
    .withMessage('Description must be text')
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must be at most 2000 characters'),
];
