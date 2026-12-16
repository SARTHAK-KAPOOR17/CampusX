const { prisma } = require('../../config/db');
const cache = require('../../services/cache');
const { sanitizePlainText } = require('../../utils/sanitize');
const AppError = require('../../utils/AppError');
const logger = require('../../utils/logger');

const UNREAD_COUNT_CACHE_KEY = (userId) => `notifications:unread:v:${userId}`;
const UNREAD_COUNT_TTL = 30; // 30 seconds
const PRICE_DROP_DEDUPE_PREFIX = 'price-drop-notif:';

/**
 * Sanitize notification title and body against XSS
 */
const sanitizeNotification = (title, body) => {
  const cleanTitle = sanitizePlainText(title).slice(0, 120);
  const cleanBody = sanitizePlainText(body).slice(0, 300);
  return { title: cleanTitle, body: cleanBody };
};

/**
 * Create a single notification (never throws - catches and logs internally)
 */
const createNotification = async (userId, type, title, body, data = null) => {
  try {
    const { title: cleanTitle, body: cleanBody } = sanitizeNotification(title, body);

    const notification = await prisma.notification.create({
      data: {
        userId,
        type,
        title: cleanTitle,
        body: cleanBody,
        data: data || null,
      },
    });

    // Invalidate unread count cache
    await cache.bumpVersion(`notifications:unread:v:${userId}`);

    return notification;
  } catch (err) {
    // Never throw - log and return null
    logger.error({ err: err.message, userId, type }, 'Failed to create notification');
    return null;
  }
};

/**
 * Create multiple notifications (never throws - catches and logs internally)
 * Invalidates unread count cache for EVERY recipient
 */
const createManyNotifications = async (notifications) => {
  try {
    const sanitized = notifications.map((n) => {
      const { title: cleanTitle, body: cleanBody } = sanitizeNotification(n.title, n.body);
      return {
        userId: n.userId,
        type: n.type,
        title: cleanTitle,
        body: cleanBody,
        data: n.data || null,
      };
    });

    // Bulk create notifications
    const created = await prisma.notification.createMany({
      data: sanitized,
      skipDuplicates: false,
    });

    // Invalidate unread count cache for ALL recipients
    const userIds = [...new Set(notifications.map((n) => n.userId))];
    await Promise.all(
      userIds.map((userId) => cache.bumpVersion(`notifications:unread:v:${userId}`))
    );

    return created;
  } catch (err) {
    logger.error({ err: err.message }, 'Failed to create notifications');
    return { count: 0 };
  }
};

/**
 * Get user's notifications with cursor pagination
 */
const getNotifications = async (userId, { cursor = null, limit = 20, unreadOnly = false, type = null }) => {
  const safeLimit = Math.min(50, Math.max(1, parseInt(limit) || 20));

  const where = {
    userId,
    ...(unreadOnly ? { readAt: null } : {}),
    ...(type ? { type } : {}),
  };

  // Cursor-based pagination: cursor is base64 encoded "createdAt|id"
  let cursorCondition = {};
  if (cursor) {
    try {
      const decoded = Buffer.from(cursor, 'base64').toString('utf-8');
      const [createdAt, id] = decoded.split('|');
      cursorCondition = {
        OR: [
          { createdAt: { lt: new Date(createdAt) } },
          { createdAt: new Date(createdAt), id: { lt: id } },
        ],
      };
    } catch {
      // Invalid cursor, ignore
    }
  }

  const notifications = await prisma.notification.findMany({
    where: { ...where, ...cursorCondition },
    take: safeLimit + 1, // Fetch one extra to determine hasNext
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });

  let hasNext = false;
  let nextCursor = null;
  if (notifications.length > safeLimit) {
    hasNext = true;
    const last = notifications[safeLimit - 1];
    const nextCursorStr = `${last.createdAt.toISOString()}|${last.id}`;
    nextCursor = Buffer.from(nextCursorStr).toString('base64');
    notifications.pop(); // Remove the extra item
  }

  return {
    notifications,
    pagination: {
      hasNext,
      nextCursor,
    },
  };
};

/**
 * Get unread notifications count (Redis cached 30s)
 */
const getUnreadCount = async (userId) => {
  const cacheKey = `notifications:unread:v:${userId}`;

  const cached = await cache.getVersion(`notifications:unread:v:${userId}`);
  if (cached) {
    // Version exists, but we need the actual count
    // We'll fetch from cache or DB
  }

  const cachedCount = await cache.get(`notifications:unread:${userId}`);
  if (cachedCount !== null) {
    return cachedCount;
  }

  const count = await prisma.notification.count({
    where: {
      userId,
      readAt: null,
    },
  });

  await cache.set(`notifications:unread:${userId}`, count, 30); // 30 seconds TTL
  return count;
};

/**
 * Mark a notification as read
 */
const markAsRead = async (userId, notificationId) => {
  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!notification) {
    throw new AppError('Notification not found', 404);
  }

  if (notification.userId !== userId) {
    throw new AppError('Forbidden', 403);
  }

  if (notification.readAt) {
    return { alreadyRead: true };
  }

  await prisma.notification.update({
    where: { id: notificationId },
    data: { readAt: new Date() },
  });

  // Invalidate unread count cache
  await cache.bumpVersion(`notifications:unread:v:${userId}`);

  return { success: true };
};

/**
 * Mark all notifications as read
 */
const markAllAsRead = async (userId) => {
  await prisma.notification.updateMany({
    where: {
      userId,
      readAt: null,
    },
    data: { readAt: new Date() },
  });

  // Invalidate unread count cache
  await cache.bumpVersion(`notifications:unread:v:${userId}`);

  return { success: true };
};

/**
 * Delete a notification
 */
const deleteNotification = async (userId, notificationId) => {
  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!notification) {
    throw new AppError('Notification not found', 404);
  }

  if (notification.userId !== userId) {
    throw new AppError('Forbidden', 403);
  }

  await prisma.notification.delete({
    where: { id: notificationId },
  });

  // Invalidate unread count cache if it was unread
  if (!notification.readAt) {
    await cache.bumpVersion(`notifications:unread:v:${userId}`);
  }

  return { success: true };
}

/**
 * Triggers - called from other modules
 */

// (a) Moderator sets UNDER_REVIEW or back to ACTIVE -> LISTING to seller
const triggerListingStatusChange = async (productId, oldStatus, newStatus) => {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, title: true, sellerId: true },
  });

  if (!product) return;

  const statusMap = {
    UNDER_REVIEW: 'under review',
    ACTIVE: 'active again',
  };

  await createNotification(
    product.sellerId,
    'LISTING',
    'Listing Status Updated',
    `Your listing "${product.title}" is now ${statusMap[newStatus] || newStatus.toLowerCase()}.`,
    { productId, oldStatus, newStatus }
  );
};

// (b) Expiry cron marks EXPIRED -> LISTING to seller
const triggerListingExpired = async (productId) => {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, title: true, sellerId: true },
  });

  if (!product) return;

  await createNotification(
    product.sellerId,
    'LISTING',
    'Listing Expired',
    `Your listing "${product.title}" has expired and is no longer visible to buyers.`,
    { productId, status: 'EXPIRED' }
  );
};

// (c) Price DECREASED -> ALERT to wishlisters except seller
const triggerPriceDrop = async (productId, oldPrice, newPrice) => {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, title: true, sellerId: true, wishlistItems: { select: { userId: true } } },
  });

  if (!product) return;

  const wishlisters = product.wishlistItems
    .map((w) => w.userId)
    .filter((userId) => userId !== product.sellerId);

  if (wishlisters.length === 0) return;

  const oldPriceNum = Number(oldPrice);
  const newPriceNum = Number(newPrice);

  // Dedupe: check Redis for each userId+productId
  for (const userId of wishlisters) {
    const dedupeKey = `price-drop-notif:${userId}:${productId}`;
    const sent = await cache.setIfAbsent(dedupeKey, '1', 21600); // 6 hours = 21600 seconds

    if (!sent) continue; // Already notified within 6 hours

    await createNotification(
      userId,
      'ALERT',
      'Price Drop Alert',
      `The price of "${product.title}" dropped from ₹${oldPriceNum.toLocaleString('en-IN')} to ₹${newPriceNum.toLocaleString('en-IN')}.`,
      {
        productId,
        productTitle: product.title,
        oldPrice: Number(oldPrice),
        newPrice: Number(newPrice),
      }
    );
  }
};

// (d) Wishlisted item becomes SOLD -> SALE to wishlisters
const triggerItemSold = async (productId) => {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, title: true, sellerId: true, wishlistItems: { select: { userId: true } } },
  });

  if (!product) return;

  const wishlisters = product.wishlistItems
    .map((w) => w.userId)
    .filter((userId) => userId !== product.sellerId);

  if (wishlisters.length === 0) return;

  await Promise.all(
    wishlisters.map((userId) =>
      createNotification(
        userId,
        'SALE',
        'Item Sold',
        `An item you saved "${product.title}" has been sold.`,
        { productId, productTitle: product.title, sellerId: product.sellerId }
      )
    )
  );
};

// (e) Verification success -> ALERT
const triggerVerificationSuccess = async (userId) => {
  await createNotification(
    userId,
    'ALERT',
    'Verification Successful',
    'Your college email has been verified. You can now create listings and access all marketplace features.',
    { verifiedAt: new Date().toISOString() }
  );
};

// (f) Signup including first Google sign-in -> SYSTEM welcome
const triggerWelcome = async (userId) => {
  await createNotification(
    userId,
    'SYSTEM',
    'Welcome to CampusX!',
    'Welcome to CampusX - the trusted student marketplace for Chitkara University. Start buying and selling safely on campus.',
    { welcome: true }
  );
}

module.exports = {
  createNotification,
  createManyNotifications: createManyNotifications,
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  // Triggers
  triggerListingStatusChange,
  triggerListingExpired,
  triggerPriceDrop,
  triggerItemSold,
  triggerVerificationSuccess,
  triggerWelcome,
};