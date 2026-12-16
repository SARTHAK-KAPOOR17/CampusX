const notificationsService = require('./notifications.service');
const asyncHandler = require('../../utils/asyncHandler');
const { successResponse } = require('../../utils/response');

const getNotifications = asyncHandler(async (req, res) => {
  const { cursor, limit, unreadOnly, type } = req.query;
  const result = await notificationsService.getNotifications(req.user.id, {
    cursor,
    limit: parseInt(limit, 10) || 20,
    unreadOnly: unreadOnly === true, // validator already converted it with toBoolean()
    type: type || null,
  });
  return successResponse(res, result, 'Notifications retrieved');
});

const getUnreadCount = asyncHandler(async (req, res) => {
  const unreadCount = await notificationsService.getUnreadCount(req.user.id);
  return successResponse(res, { unreadCount }, 'Unread count retrieved');
});

const markAsRead = asyncHandler(async (req, res) => {
  const result = await notificationsService.markAsRead(req.user.id, req.params.id);
  return successResponse(res, null, result.alreadyRead ? 'Already marked as read' : 'Marked as read');
});

const markAllAsRead = asyncHandler(async (req, res) => {
  await notificationsService.markAllAsRead(req.user.id);
  return successResponse(res, null, 'All notifications marked as read');
});

const deleteNotification = asyncHandler(async (req, res) => {
  await notificationsService.deleteNotification(req.user.id, req.params.id);
  return successResponse(res, null, 'Notification deleted');
});

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
};
