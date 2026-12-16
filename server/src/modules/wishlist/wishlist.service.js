const { prisma } = require('../../config/db');
const cache = require('../../services/cache');
const AppError = require('../../utils/AppError');
const { formatProductListItem, PRODUCT_LIST_INCLUDE } = require('../products/products.service');

const WISHLIST_MAX_ITEMS = 200;
const WISHLIST_IDS_CACHE_KEY = (userId) => `wishlist:ids:${userId}`;
const WISHLIST_IDS_TTL = 300; // 5 minutes

/**
 * Add a product to user's wishlist
 * Idempotent: returns 200 if already in wishlist
 */
const addToWishlist = async (userId, productId) => {
  // Check if product exists and is wishlistable
  const product = await prisma.product.findFirst({
    where: { id: productId, deletedAt: null },
    select: { id: true, status: true, sellerId: true },
  });

  if (!product) {
    throw new AppError('Product not found', 404);
  }

  // Only ACTIVE or RESERVED listings can be wishlisted
  if (product.status !== 'ACTIVE' && product.status !== 'RESERVED') {
    throw new AppError('Only active or reserved listings can be added to wishlist', 400);
  }

  // Cannot wishlist own listing
  if (product.sellerId === userId) {
    throw new AppError('Cannot add your own listing to wishlist', 400);
  }

  // Check current wishlist count
  const currentCount = await prisma.wishlistItem.count({
    where: { userId },
  });

  // Check if already in wishlist (idempotent)
  const existing = await prisma.wishlistItem.findUnique({
    where: {
      userId_productId: {
        userId,
        productId,
      },
    },
  });

  if (existing) {
    // Idempotent: return success if already in wishlist
    return { alreadyExists: true };
  }

  // Check max items cap
  if (currentCount >= 200) {
    throw new AppError('Wishlist limit reached (max 200 items)', 422);
  }

  try {
    await prisma.wishlistItem.create({
      data: {
        userId,
        productId,
      },
    });
  } catch (err) {
    // A concurrent add (double click) already created the row.
    if (err.code === 'P2002') return { alreadyExists: true };
    throw err;
  }

  // Invalidate cache
  await cache.del(`wishlist:ids:${userId}`);

  return { alreadyExists: false };
};

/**
 * Remove a product from user's wishlist
 */
const removeFromWishlist = async (userId, productId) => {
  const existing = await prisma.wishlistItem.findUnique({
    where: {
      userId_productId: {
        userId,
        productId,
      },
    },
  });

  if (!existing) {
    return { removed: false };
  }

  await prisma.wishlistItem.delete({
    where: {
      userId_productId: {
        userId,
        productId,
      },
    },
  });

  // Invalidate cache
  await cache.del(`wishlist:ids:${userId}`);

  return { removed: true };
};

/**
 * Get user's wishlist with pagination
 * Returns products in marketplace card shape with seller summary and primaryImage
 * SOLD/EXPIRED/UNDER_REVIEW items stay visible with their status
 * Soft-deleted excluded
 */
const getWishlist = async (userId, { page = 1, limit = 12 }) => {
  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    prisma.wishlistItem.findMany({
      where: { userId },
      skip,
      take: limitNum,
      orderBy: { createdAt: 'desc' },
      include: { product: { include: PRODUCT_LIST_INCLUDE } },
    }),
    prisma.wishlistItem.count({ where: { userId } }),
  ]);

  // Soft-deleted listings drop out; SOLD/EXPIRED/UNDER_REVIEW stay visible with their status.
  const products = await Promise.all(
    items
      .filter((item) => item.product && !item.product.deletedAt)
      .map(async (item) => ({ ...(await formatProductListItem(item.product)), isWishlisted: true }))
  );

  return {
    products,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      hasNext: pageNum * limitNum < total,
    },
  };
};

/**
 * Get user's wishlist product IDs (Redis cached)
 */
const getWishlistIds = async (userId) => {
  const cacheKey = `wishlist:ids:${userId}`;
  const cached = await cache.get(cacheKey);
  if (cached) return cached;

  const items = await prisma.wishlistItem.findMany({
    where: { userId },
    select: { productId: true },
  });

  const ids = items.map((item) => item.productId);
  await cache.set(cacheKey, ids, 300); // 5 minutes TTL
  return ids;
}

module.exports = {
  addToWishlist,
  removeFromWishlist,
  getWishlist,
  getWishlistIds,
};