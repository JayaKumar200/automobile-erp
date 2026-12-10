const express = require('express');
const { authenticateToken } = require('../middleware/auth.middleware');
const notificationController = require('../controller/notification.controller');

const router = express.Router();

router.use(authenticateToken);

router.get('/', notificationController.listNotifications);
router.patch('/read-all', notificationController.markAllNotificationsAsRead);
router.patch('/:id/read', notificationController.markNotificationAsRead);
router.delete('/:id', notificationController.deleteNotification);

module.exports = router;
