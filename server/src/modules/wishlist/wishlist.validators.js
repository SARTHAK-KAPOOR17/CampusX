const { body, param } = require('express-validator');

exports.addToWishlistValidation = [
  param('productId')
    .isUUID()
    .withMessage('Product ID must be a valid UUID'),
];

exports.removeFromWishlistValidation = [
  param('productId')
    .isUUID()
    .withMessage('Product ID must be a valid UUID'),
];

exports.getWishlistValidation = [
  // No specific validation needed for GET /api/wishlist
];