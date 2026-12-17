const express = require('express');
const { authenticate, requireVerifiedStudent } = require('../../middleware/auth');
const { messageLimiter } = require('../../middleware/security');
const validate = require('../../middleware/validator');
const controller = require('./offers.controller');
const v = require('./offers.validators');

const router = express.Router();

// Only verified students can make or answer offers (Constraints.md)
router.use(authenticate, requireVerifiedStudent);

router.post('/', messageLimiter, validate(v.createOfferValidation), controller.createOffer);
router.get('/', validate(v.listOffersValidation), controller.listOffers);
router.patch('/:id/accept', validate(v.offerIdValidation), controller.accept);
router.patch('/:id/decline', validate(v.offerIdValidation), controller.decline);
router.patch('/:id/withdraw', validate(v.offerIdValidation), controller.withdraw);
router.post('/:id/counter', messageLimiter, validate(v.counterValidation), controller.counter);

module.exports = router;
