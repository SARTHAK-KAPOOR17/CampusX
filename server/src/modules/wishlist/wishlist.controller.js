const wishlistService = require('./wishlist.service');
const asyncHandler = require('../../utils/asyncHandler');
const { successResponse, errorResponse } = require('../../utils/response');

const addToWishlist = asyncHandler(async (req, res) => {
  const result = await wishlistService.addToWishlist(req.user.id, req.params.productId);
  return result.alreadyExists
    ? successResponse(res, { isWishlisted: true }, 'Already in wishlist', 200)
    : successResponse(res, { isWishlisted: true }, 'Added to wishlist', 201);
});

const removeFromWishlist = asyncHandler(async (req, res) => {
  const result = await wishlistService.removeFromWishlist(req.user.id, req.params.productId);
  if (!result.removed) return errorResponse(res, 'Item not in wishlist', 404);
  return successResponse(res, { isWishlisted: false }, 'Removed from wishlist');
});

const getWishlist = asyncHandler(async (req, res) => {
  const { page = 1, limit = 12 } = req.query;
  const result = await wishlistService.getWishlist(req.user.id, { page, limit });
  return successResponse(res, result, 'Wishlist retrieved');
});

const getWishlistIds = asyncHandler(async (req, res) => {
  const ids = await wishlistService.getWishlistIds(req.user.id);
  return successResponse(res, { ids }, 'Wishlist ids retrieved');
});

module.exports = {
  addToWishlist,
  removeFromWishlist,
  getWishlist,
  getWishlistIds,
};
