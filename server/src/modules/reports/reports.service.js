const { prisma } = require('../../config/db');
const AppError = require('../../utils/AppError');
const { sanitizePlainText } = require('../../utils/sanitize');

const createReport = async (user, { targetType, targetId, reason, details }) => {
  if (targetType === 'LISTING') {
    const product = await prisma.product.findFirst({ where: { id: targetId, deletedAt: null }, select: { sellerId: true } });
    if (!product) throw new AppError('Listing not found.', 404);
    if (product.sellerId === user.id) throw new AppError('You cannot report your own listing.', 400);
  } else {
    const target = await prisma.user.findFirst({ where: { id: targetId, isActive: true }, select: { id: true } });
    if (!target) throw new AppError('User not found.', 404);
    if (target.id === user.id) throw new AppError('You cannot report yourself.', 400);
  }

  const cleanDetails = details ? sanitizePlainText(details).slice(0, 500) || null : null;
  try {
    const report = await prisma.report.create({
      data: { reporterId: user.id, targetType, targetId, reason, details: cleanDetails },
    });
    return { id: report.id, status: report.status };
  } catch (err) {
    if (err.code === 'P2002') throw new AppError('You have already reported this.', 409);
    throw err;
  }
};

// Read-only for moderators. Resolving reports belongs to the Day 16 moderation work.
const listReports = async ({ status = 'OPEN', page = 1, limit = 20 } = {}) => {
  const take = Math.min(100, Math.max(1, limit));
  const where = { status };
  const [reports, total] = await Promise.all([
    prisma.report.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (Math.max(1, page) - 1) * take,
      take,
      include: { reporter: { select: { id: true, name: true } } },
    }),
    prisma.report.count({ where }),
  ]);
  return { reports, page: Math.max(1, page), total };
};

module.exports = { createReport, listReports };
