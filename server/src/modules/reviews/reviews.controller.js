const reviewsService = require('./reviews.service');
const asyncHandler = require('../../utils/asyncHandler');
const { successResponse } = require('../../utils/response');

const createReview = asyncHandler(async (req, res) => {
  const review = await reviewsService.createReview(req.user, req.body);
  return successResponse(res, { review }, 'Review saved', 201);
});

const saleStatus = asyncHandler(async (req, res) => {
  const status = await reviewsService.getSaleStatus(req.user, req.query.productId);
  return successResponse(res, status, 'Review status retrieved');
});

const listReviews = asyncHandler(async (req, res) => {
  const result = await reviewsService.listForUser(req.query.userId, { page: req.query.page, limit: req.query.limit });
  return successResponse(res, result, 'Reviews retrieved');
});

module.exports = { createReview, saleStatus, listReviews };
