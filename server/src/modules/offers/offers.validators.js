const { body, param, query } = require('express-validator');

const amount = body('amount')
  .isDecimal({ decimal_digits: '0,2' })
  .withMessage('Amount must have at most 2 decimal places')
  .bail()
  .isFloat({ gt: 0, max: 99999999.99 })
  .withMessage('Amount must be greater than 0')
  .toFloat();

exports.createOfferValidation = [
  body('productId').isUUID().withMessage('A valid productId is required'),
  amount,
];

exports.offerIdValidation = [param('id').isUUID().withMessage('Invalid offer id')];

exports.counterValidation = [...exports.offerIdValidation, amount];

exports.listOffersValidation = [query('conversationId').isUUID().withMessage('A valid conversationId is required')];
