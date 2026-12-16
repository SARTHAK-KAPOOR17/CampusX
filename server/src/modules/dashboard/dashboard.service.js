const { prisma } = require('../../config/db');
const cache = require('../../services/cache');

/**
 * Get dashboard summary for authenticated user
 * One grouped query with aggregation, cached 30s per user
 */
const getDashboardSummary = async (userId) => {
  const cacheKey = `dashboard:summary:${userId}`;

  const cached = await cache.get(cacheKey);
  if (cached) return cached;

  // One grouped query to get all counts
  const [
    listingsByStatusRaw,
    wishlistCount,
    unreadNotifications,
    totalViewsResult,
    soldCountResult,
  ] = await Promise.all([
    // Listings by status
    prisma.product.groupBy({
      by: ['status'],
      where: {
        sellerId: userId,
        deletedAt: null,
      },
      _count: { id: true },
    }),

    // Wishlist count
    prisma.wishlistItem.count({ where: { userId: userId } }),

    // Unread notifications count
    prisma.notification.count({
      where: { userId, readAt: null },
    }),

    // Total views across all listings
    prisma.product.aggregate({
      where: {
        sellerId: userId,
        deletedAt: null,
      },
      _sum: { viewCount: true },
    }),

    // Sold count
    prisma.product.count({
      where: {
        sellerId: userId,
        status: 'SOLD',
        deletedAt: null,
      },
    }),
  ]);

  // Transform listingsByStatus
  const statusOrder = ['DRAFT', 'ACTIVE', 'RESERVED', 'SOLD', 'EXPIRED', 'UNDER_REVIEW'];
  const listingsByStatus = {};
  for (const status of statusOrder) {
    const found = listingsByStatusRaw.find((l) => l.status === status);
    listingsByStatus[status] = found ? found._count.id : 0;
  }

  const totalViews = totalViewsResult._sum.viewCount || 0;
  const soldCount = soldCountResult;

  const summary = {
    listingsByStatus,
    wishlistCount,
    unreadNotifications,
    totalViews,
    soldCount,
    purchases: { count: 0, comingSoon: true },
    offers: { count: 0, comingSoon: true },
    sales: { count: 0, comingSoon: true },
  };

  // Cache for 30 seconds
  await cache.set(`dashboard:summary:${userId}`, summary, 30);

  return summary;
}

module.exports = {
  getDashboardSummary,
};