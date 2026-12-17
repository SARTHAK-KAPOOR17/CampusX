const { prisma } = require('../../config/db');
const storage = require('../../services/storage');
const AppError = require('../../utils/AppError');
const { sanitizePlainText } = require('../../utils/sanitize');

// Product has no buyer column: the only sale record is the one ACCEPTED offer on a SOLD listing.
// A deleted (soft) listing can still be reviewed: the sale happened.
const resolveSale = async (productId) => {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, title: true, sellerId: true, status: true, offers: { where: { status: 'ACCEPTED' }, select: { buyerId: true } } },
  });
  if (!product) throw new AppError('Listing not found.', 404);
  if (product.status !== 'SOLD') throw new AppError('Only sold listings can be reviewed.', 409);
  if (product.offers.length !== 1) {
    throw new AppError('This sale was not agreed through an offer, so it cannot be reviewed.', 409);
  }
  return { product, buyerId: product.offers[0].buyerId, sellerId: product.sellerId };
};

const formatReview = (r) => ({
  id: r.id,
  productId: r.productId,
  rating: r.rating,
  comment: r.comment,
  createdAt: r.createdAt,
});

const createReview = async (user, { productId, rating, comment }) => {
  const sale = await resolveSale(productId);
  if (user.id !== sale.buyerId && user.id !== sale.sellerId) {
    throw new AppError('Only the buyer and the seller of this sale can review it.', 403);
  }
  const revieweeId = user.id === sale.buyerId ? sale.sellerId : sale.buyerId; // never taken from the client
  const cleanComment = comment ? sanitizePlainText(comment).slice(0, 500) || null : null;

  try {
    const review = await prisma.$transaction(async (tx) => {
      // Lock the reviewee so two reviews of the same person recalculate one after the other.
      // NO KEY UPDATE, not UPDATE: the review insert takes a key-share lock on both users, and a plain
      // UPDATE lock would deadlock when buyer and seller review each other at the same time.
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${revieweeId} FOR NO KEY UPDATE`;
      const created = await tx.review.create({
        data: { productId, reviewerId: user.id, revieweeId, rating, comment: cleanComment },
      });
      const stats = await tx.review.aggregate({ where: { revieweeId }, _avg: { rating: true }, _count: { rating: true } });
      await tx.user.update({
        where: { id: revieweeId },
        data: { ratingAverage: Math.round(stats._avg.rating * 10) / 10, ratingCount: stats._count.rating },
      });
      return created;
    });
    return formatReview(review);
  } catch (err) {
    if (err.code === 'P2002') throw new AppError('You have already reviewed this sale.', 409); // aborts the transaction, so mapped here
    throw err;
  }
};

// What the chat strip needs: may I review this sale, and did I already?
const getSaleStatus = async (user, productId) => {
  let sale;
  try {
    sale = await resolveSale(productId);
  } catch (err) {
    if (err instanceof AppError) return { canReview: false, review: null };
    throw err;
  }
  if (user.id !== sale.buyerId && user.id !== sale.sellerId) return { canReview: false, review: null };
  const mine = await prisma.review.findUnique({ where: { productId_reviewerId: { productId, reviewerId: user.id } } });
  return { canReview: !mine, review: mine ? formatReview(mine) : null };
};

// Public: reviews a user received. Only the reviewer's id, name and avatar are exposed.
const listForUser = async (userId, { page = 1, limit = 10 } = {}) => {
  const take = Math.min(20, Math.max(1, limit));
  const skip = (Math.max(1, page) - 1) * take;
  const where = { revieweeId: userId };
  const [rows, total] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip,
      take,
      include: {
        reviewer: { select: { id: true, name: true, avatarKey: true } },
        product: { select: { id: true, title: true } },
      },
    }),
    prisma.review.count({ where }),
  ]);
  const reviews = await Promise.all(
    rows.map(async (r) => ({
      ...formatReview(r),
      reviewer: {
        id: r.reviewer.id,
        name: r.reviewer.name,
        profilePictureUrl: r.reviewer.avatarKey ? await storage.getSignedReadUrl(`${r.reviewer.avatarKey}/medium.webp`) : null,
      },
      product: r.product,
    }))
  );
  return { reviews, page: Math.max(1, page), total };
};

module.exports = { createReview, getSaleStatus, listForUser };
