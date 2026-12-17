const { prisma } = require('../../config/db');

const SAMPLE_SIZE = 200;
// Below this many comparable listings a range is noise, so we show nothing.
const MIN_SAMPLE = 5;

// Linear interpolation on a sorted array.
const percentile = (sorted, p) => {
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
};

// Asking prices of the newest public listings in a category. shortcut: asking price, not sale price;
// a SOLD listing's real price is its ACCEPTED offer, which this ignores. Upgrade when sales volume exists.
const getPriceStats = async (categoryId, excludeId) => {
  const rows = await prisma.product.findMany({
    where: {
      categoryId,
      deletedAt: null,
      status: { in: ['ACTIVE', 'RESERVED'] },
      price: { not: null },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: SAMPLE_SIZE,
    select: { price: true },
  });
  if (rows.length < MIN_SAMPLE) return null;
  const prices = rows.map((r) => Number(r.price)).sort((a, b) => a - b);
  return {
    count: prices.length,
    p25: Math.round(percentile(prices, 0.25)),
    median: Math.round(percentile(prices, 0.5)),
    p75: Math.round(percentile(prices, 0.75)),
  };
};

module.exports = { getPriceStats, MIN_SAMPLE };
