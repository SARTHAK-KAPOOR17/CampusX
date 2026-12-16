const express = require('express');
const { authenticate } = require('../../middleware/auth');
const validate = require('../../middleware/validator');
const wishlistController = require('./wishlist.controller');
const { addToWishlistValidation, removeFromWishlistValidation, getWishlistValidation } = require('./wishlist.validators');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

router.post('/:productId', validate(addToWishlistValidation), wishlistController.addToWishlist);

router.delete('/:productId', validate(removeFromWishlistValidation), wishlistController.removeFromWishlist);
router.get('/', validate(getWishlistValidation), wishlistController.getWishlist);
router.get('/ids', wishlistController.getWishlistIds);

module.exports = router;