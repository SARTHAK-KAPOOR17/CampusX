// server/src/jobs/expireListings.js
const cron = require('node-cron');
const config = require('../config');
const { prisma } = require('../config/db');
const cache = require('../services/cache');
const logger = require('../utils/logger');
const notifications = require('../modules/notifications/notifications.service');
const { releaseExpiredHolds } = require('../modules/offers/offers.service');

/**
 * Marks ACTIVE non-deleted listings whose expiresAt has passed as EXPIRED.
 * Standalone exported function for direct unit testing.
 */
const expireOverdueListings = async (now = new Date()) => {
  const where = {
    status: 'ACTIVE',
    deletedAt: null,
    expiresAt: {
      lte: now,
    },
  };
  // Read ids first so each seller can be told which listing expired.
  const overdue = await prisma.product.findMany({ where, select: { id: true } });
  const ids = overdue.map((p) => p.id);

  const result = await prisma.product.updateMany({
    where: { ...where, id: { in: ids } },
    data: {
      status: 'EXPIRED',
    },
  });

  for (const id of ids) {
    await notifications
      .triggerListingExpired(id)
      .catch((err) => logger.warn({ err: err.message, productId: id }, 'Expiry notification failed'));
  }

  if (result.count > 0) {
    await Promise.all([
      cache.bumpVersion('products:version'),
      cache.delByPrefix('search:suggest:'),
    ]);
  }

  return {
    expiredCount: result.count,
  };
};

/**
 * Starts the hourly listing expiry cron job when ENABLE_CRON is enabled.
 */
const startExpiryCron = () => {
  if (!config.cron.enabled) {
    logger.info('Listing expiry cron job is disabled (ENABLE_CRON=false or test mode).');
    return null;
  }

  const task = cron.schedule('0 * * * *', async () => {
    try {
      const { released } = await releaseExpiredHolds();
      if (released > 0) logger.info({ released }, 'Released expired offer holds');
      const { expiredCount } = await expireOverdueListings();
      if (expiredCount > 0) {
        logger.info({ expiredCount }, 'Hourly listing expiry job marked overdue listings EXPIRED');
      }
    } catch (err) {
      logger.error({ err }, 'Hourly listing expiry job failed');
    }
  });

  logger.info('Listing expiry cron job scheduled (hourly at minute 0).');
  return task;
};

module.exports = {
  expireOverdueListings,
  startExpiryCron,
};
