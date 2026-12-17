const reportsService = require('./reports.service');
const asyncHandler = require('../../utils/asyncHandler');
const { successResponse } = require('../../utils/response');

const createReport = asyncHandler(async (req, res) => {
  const report = await reportsService.createReport(req.user, req.body);
  return successResponse(res, { report }, 'Report received', 201);
});

const listReports = asyncHandler(async (req, res) => {
  const result = await reportsService.listReports(req.query);
  return successResponse(res, result, 'Reports retrieved');
});

module.exports = { createReport, listReports };
