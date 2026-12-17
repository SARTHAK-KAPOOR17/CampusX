const { prisma } = require('../../config/db');
const cache = require('../../services/cache');
const events = require('../../services/events');
const AppError = require('../../utils/AppError');
const logger = require('../../utils/logger');
const chatService = require('../chat/chat.service');
const { createNotification } = require('../notifications/notifications.service');

const HOLD_HOURS = 48; // accepted offers reserve the listing for this long (constant on purpose, no env var)

const formatOffer = (o) => ({
  id: o.id,
  productId: o.productId,
  buyerId: o.buyerId,
  sellerId: o.sellerId,
  amount: Number(o.amount),
  proposedBy: o.proposedBy,
  status: o.status,
  parentOfferId: o.parentOfferId,
  holdUntil: o.holdUntil,
  createdAt: o.createdAt,
});

const bustProductCaches = (productId) =>
  Promise.all([
    cache.bumpVersion('products:version'),
    cache.delByPrefix('search:suggest:'),
    cache.del(`products:detail:${productId}`),
  ]);

// Tell the other party; never fails the request (createNotification never throws).
const tell = async (offer, toUserId, title, body) => {
  const conv = await prisma.conversation.findUnique({
    where: { productId_buyerId: { productId: offer.productId, buyerId: offer.buyerId } },
    select: { id: true },
  });
  return createNotification(toUserId, 'OFFER', title, body, {
    productId: offer.productId,
    offerId: offer.id,
    conversationId: conv?.id || null,
  });
};

const lockProduct = (tx, productId) => tx.$queryRaw`SELECT id FROM products WHERE id = ${productId} FOR UPDATE`;

const createOffer = async (user, { productId, amount }) => {
  const product = await prisma.product.findFirst({
    where: { id: productId, deletedAt: null, status: 'ACTIVE' },
    select: { id: true, title: true, sellerId: true, price: true, isNegotiable: true },
  });
  if (!product) throw new AppError('This listing is not open for offers.', 404);
  if (product.sellerId === user.id) throw new AppError('You cannot make an offer on your own listing.', 400);
  if (!product.isNegotiable) throw new AppError('The seller is not accepting offers on this listing.', 409);
  if (product.price !== null && amount > Number(product.price)) {
    throw new AppError('An offer cannot be higher than the asking price.', 400);
  }

  const offer = await prisma.$transaction(async (tx) => {
    await lockProduct(tx, productId); // serialises concurrent offers so the open-offer check below is safe
    const open = await tx.offer.findFirst({
      where: { productId, buyerId: user.id, status: 'PENDING' },
      select: { id: true },
    });
    if (open) throw new AppError('You already have an open offer on this listing.', 409);
    return tx.offer.create({
      data: { productId, buyerId: user.id, sellerId: product.sellerId, amount, proposedBy: 'BUYER' },
    });
  });

  const conversation = await chatService.startConversation(user, productId); // sellers find offers in the thread
  // Sellers only list conversations with activity: an offer counts, so it shows up in their inbox.
  await prisma.conversation.update({ where: { id: conversation.id }, data: { lastMessageAt: new Date() } });
  await tell(offer, product.sellerId, 'New offer', `You received an offer of ₹${amount} on "${product.title}".`);
  return { ...formatOffer(offer), conversationId: conversation.id };
};

const listForConversation = async (user, conversationId) => {
  const conv = await prisma.conversation.findFirst({
    where: { id: conversationId, OR: [{ buyerId: user.id }, { sellerId: user.id }] },
    select: { productId: true, buyerId: true },
  });
  if (!conv) throw new AppError('Conversation not found.', 404); // 404 so outsiders cannot probe ids
  const offers = await prisma.offer.findMany({
    where: { productId: conv.productId, buyerId: conv.buyerId },
    orderBy: { createdAt: 'desc' },
    take: 20, // shortcut: newest 20, no paging; add a cursor if one thread ever needs more
  });
  return offers.map(formatOffer);
};

// Loads an offer the user is part of (404 otherwise).
const findMyOffer = async (user, offerId) => {
  const offer = await prisma.offer.findFirst({
    where: { id: offerId, OR: [{ buyerId: user.id }, { sellerId: user.id }] },
    include: { product: { select: { title: true } } },
  });
  if (!offer) throw new AppError('Offer not found.', 404);
  return offer;
};

// Only the party who did NOT make the amount may accept, decline or counter it.
const assertCanRespond = (offer, user) => {
  const responderId = offer.proposedBy === 'BUYER' ? offer.sellerId : offer.buyerId;
  if (responderId !== user.id) throw new AppError('You cannot respond to your own offer.', 403);
};

const otherParty = (offer, user) => (offer.buyerId === user.id ? offer.sellerId : offer.buyerId);

const reload = async (offerId) => formatOffer(await prisma.offer.findUnique({ where: { id: offerId } }));

const accept = async (user, offerId) => {
  const offer = await findMyOffer(user, offerId);
  assertCanRespond(offer, user);

  const holdUntil = new Date(Date.now() + HOLD_HOURS * 3600 * 1000);
  const losers = await prisma.$transaction(async (tx) => {
    // Product first, always: concurrent accepts then queue on this row instead of deadlocking on each other's offers.
    // Conditional update: of two concurrent accepts only one finds the listing still ACTIVE.
    const held = await tx.product.updateMany({
      where: { id: offer.productId, status: 'ACTIVE', deletedAt: null },
      data: { status: 'RESERVED' },
    });
    if (held.count !== 1) throw new AppError('This listing is no longer available.', 409);
    const won = await tx.offer.updateMany({ where: { id: offerId, status: 'PENDING' }, data: { status: 'ACCEPTED', holdUntil } });
    if (won.count !== 1) throw new AppError('This offer is no longer open.', 409);
    const others = await tx.offer.findMany({
      where: { productId: offer.productId, status: 'PENDING', id: { not: offerId } },
    });
    await tx.offer.updateMany({ where: { id: { in: others.map((o) => o.id) } }, data: { status: 'DECLINED' } });
    return others;
  });

  await bustProductCaches(offer.productId);
  // After the commit: a rolled-back or 409 accept never reaches this line.
  events.publish('offer.accepted', {
    actorId: user.id,
    entityId: offerId,
    data: { productId: offer.productId, buyerId: offer.buyerId, sellerId: offer.sellerId },
  });
  const acceptedByBuyer = user.id === offer.buyerId; // the buyer accepts a counter; otherwise the seller accepts an offer
  await tell(
    offer,
    otherParty(offer, user),
    'Offer accepted',
    acceptedByBuyer
      ? `The buyer accepted your counter on "${offer.product.title}". The item is reserved for ${HOLD_HOURS} hours.`
      : `Your offer on "${offer.product.title}" was accepted. The item is held for you for ${HOLD_HOURS} hours.`
  );
  for (const lost of losers) {
    // A lost offer or counter always sits in some buyer's thread: tell that buyer.
    await tell(lost, lost.buyerId, 'Offer declined', `Your offer on "${offer.product.title}" was declined because the item was reserved.`);
  }
  return reload(offerId);
};

const decline = async (user, offerId) => {
  const offer = await findMyOffer(user, offerId);
  assertCanRespond(offer, user);
  const res = await prisma.offer.updateMany({ where: { id: offerId, status: 'PENDING' }, data: { status: 'DECLINED' } });
  if (res.count !== 1) throw new AppError('This offer is no longer open.', 409);
  await tell(offer, otherParty(offer, user), 'Offer declined', `Your offer on "${offer.product.title}" was declined.`);
  return reload(offerId);
};

const withdraw = async (user, offerId) => {
  const offer = await findMyOffer(user, offerId);
  const proposerId = offer.proposedBy === 'BUYER' ? offer.buyerId : offer.sellerId;
  if (proposerId !== user.id) throw new AppError('You can only withdraw your own offer.', 403);
  const res = await prisma.offer.updateMany({ where: { id: offerId, status: 'PENDING' }, data: { status: 'WITHDRAWN' } });
  if (res.count !== 1) throw new AppError('This offer is no longer open.', 409);
  await tell(offer, otherParty(offer, user), 'Offer withdrawn', `The offer on "${offer.product.title}" was withdrawn.`);
  return reload(offerId);
};

// Seller answers a buyer offer with a new amount. One round: the buyer then accepts or declines.
const counter = async (user, offerId, amount) => {
  const offer = await findMyOffer(user, offerId);
  assertCanRespond(offer, user);
  if (offer.proposedBy !== 'BUYER') throw new AppError('Only a buyer offer can be countered.', 409);

  const product = await prisma.product.findFirst({
    where: { id: offer.productId, deletedAt: null, status: 'ACTIVE' },
    select: { price: true },
  });
  if (!product) throw new AppError('This listing is not open for offers.', 409);
  if (product.price !== null && amount > Number(product.price)) {
    throw new AppError('A counter cannot be higher than the asking price.', 400);
  }

  const created = await prisma.$transaction(async (tx) => {
    await lockProduct(tx, offer.productId);
    const res = await tx.offer.updateMany({ where: { id: offerId, status: 'PENDING' }, data: { status: 'COUNTERED' } });
    if (res.count !== 1) throw new AppError('This offer is no longer open.', 409);
    return tx.offer.create({
      data: {
        productId: offer.productId, buyerId: offer.buyerId, sellerId: offer.sellerId,
        amount, proposedBy: 'SELLER', parentOfferId: offerId,
      },
    });
  });

  await tell(created, offer.buyerId, 'Counter offer', `The seller countered with ₹${amount} on "${offer.product.title}".`);
  return formatOffer(created);
};

/**
 * Frees listings whose hold ran out: offer ACCEPTED -> EXPIRED, product RESERVED -> ACTIVE.
 * Only touches products still RESERVED, so a SOLD or UNDER_REVIEW listing is never changed.
 * shortcut: runs from the hourly job, so a hold can overrun by up to an hour; use a finer schedule if that matters.
 */
const releaseExpiredHolds = async (now = new Date()) => {
  const due = await prisma.offer.findMany({
    where: { status: 'ACCEPTED', holdUntil: { lte: now }, product: { status: 'RESERVED', deletedAt: null } },
    include: { product: { select: { title: true } } },
  });
  let released = 0;
  for (const offer of due) {
    const done = await prisma.$transaction(async (tx) => {
      const freed = await tx.product.updateMany({ where: { id: offer.productId, status: 'RESERVED', deletedAt: null }, data: { status: 'ACTIVE' } });
      if (freed.count !== 1) return false;
      await tx.offer.updateMany({ where: { id: offer.id, status: 'ACCEPTED' }, data: { status: 'EXPIRED' } });
      return true;
    });
    if (!done) continue;
    released += 1;
    await bustProductCaches(offer.productId);
    const msg = `The hold on "${offer.product.title}" has ended and the item is available again.`;
    await tell(offer, offer.buyerId, 'Hold ended', msg);
    await tell(offer, offer.sellerId, 'Hold ended', msg);
  }
  return { released };
};

// Seller took the listing out of RESERVED by hand: the accepted offer no longer holds anything.
const closeAcceptedOffer = (productId) =>
  prisma.offer
    .updateMany({ where: { productId, status: 'ACCEPTED' }, data: { status: 'EXPIRED' } })
    .catch((err) => logger.warn({ err: err.message, productId }, 'Closing accepted offer failed'));

module.exports = { createOffer, listForConversation, accept, decline, withdraw, counter, releaseExpiredHolds, closeAcceptedOffer, HOLD_HOURS };
