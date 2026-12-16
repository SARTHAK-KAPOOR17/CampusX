const dashboardService = require('./dashboard.service');
const asyncHandler = require('../../utils/asyncHandler');
const { successResponse } = require('../../utils/response');

const getDashboardSummary = asyncHandler(async (req, res) => {
  const summary = await dashboardService.getDashboardSummary(req.user.id);
  return successResponse(res, summary, 'Dashboard summary retrieved');
});

module.exports = {
  getDashboardSummary,
};
