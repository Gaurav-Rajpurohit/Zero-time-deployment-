const express = require('express');
const router  = express.Router();
const NotificationController = require('../controllers/notificationController');
const { verifyToken } = require('../middleware/auth');

// Public — health check
router.get('/health', NotificationController.health);

// Internal — service to service (no user token, called by other services)
router.post('/create', NotificationController.createNotification);

// Protected — requires user JWT
router.get('/',                   verifyToken, NotificationController.getMyNotifications);
router.get('/unread-count',       verifyToken, NotificationController.getUnreadCount);
router.patch('/mark-all-read',    verifyToken, NotificationController.markAllAsRead);
router.patch('/:id/read',         verifyToken, NotificationController.markAsRead);
router.delete('/:id',             verifyToken, NotificationController.deleteNotification);

module.exports = router;
