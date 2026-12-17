const offersService = require('./offers.service');
const asyncHandler = require('../../utils/asyncHandler');
const { successResponse } = require('../../utils/response');

const createOffer = asyncHandler(async (req, res) => {
  const offer = await offersService.createOffer(req.user, req.body);
  return successResponse(res, { offer }, 'Offer sent', 201);
});

const listOffers = asyncHandler(async (req, res) => {
  const offers = await offersService.listForConversation(req.user, req.query.conversationId);
  return successResponse(res, { offers }, 'Offers retrieved');
});

const accept = asyncHandler(async (req, res) =>
  successResponse(res, { offer: await offersService.accept(req.user, req.params.id) }, 'Offer accepted'));

const decline = asyncHandler(async (req, res) =>
  successResponse(res, { offer: await offersService.decline(req.user, req.params.id) }, 'Offer declined'));

const withdraw = asyncHandler(async (req, res) =>
  successResponse(res, { offer: await offersService.withdraw(req.user, req.params.id) }, 'Offer withdrawn'));

const counter = asyncHandler(async (req, res) =>
  successResponse(res, { offer: await offersService.counter(req.user, req.params.id, req.body.amount) }, 'Counter offer sent', 201));

module.exports = { createOffer, listOffers, accept, decline, withdraw, counter };
