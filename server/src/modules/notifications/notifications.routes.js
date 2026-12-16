const express = require('express');
const { authenticate } = require('../../middleware/auth');
const validate = require('../../middleware/validator');
const notificationsController = require('./notifications.controller');
const { getNotificationsValidation, markAsReadValidation } = require('./notifications.validators');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

router.get('/', validate(getNotificationsValidation), notificationsController.getNotifications);
router.get('/unread-count', notificationsController.getUnreadCount);
router.patch('/:id/read', validate(markAsReadValidation), notificationsController.markAsRead);
router.post('/read-all', notificationsController.markAllAsRead);
router.delete('/:id', validate(markAsReadValidation), notificationsController.deleteNotification);

module.exports = router;