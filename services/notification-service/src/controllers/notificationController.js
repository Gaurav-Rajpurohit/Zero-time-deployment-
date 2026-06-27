const NotificationModel = require('../models/notificationModel');

const NotificationController = {

  // POST /api/notifications/create
  // Called INTERNALLY by other services (Task Service, etc.)
  // This is service-to-service communication
  async createNotification(req, res) {
    try {
      const { user_id, type, title, message, metadata } = req.body;

      if (!user_id || !type || !title || !message) {
        return res.status(400).json({
          success: false,
          message: 'user_id, type, title, message are required'
        });
      }

      const notification = await NotificationModel.create({
        user_id, type, title, message, metadata
      });

      return res.status(201).json({
        success: true,
        message: 'Notification created',
        data: notification
      });

    } catch (error) {
      console.error('createNotification error:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  },

  // GET /api/notifications
  // Get all notifications for logged-in user
  async getMyNotifications(req, res) {
    try {
      const notifications = await NotificationModel.findByUserId(
        req.user.userId
      );

      const unreadCount = await NotificationModel.getUnreadCount(
        req.user.userId
      );

      return res.status(200).json({
        success: true,
        unread_count: unreadCount,
        count: notifications.length,
        data: notifications
      });

    } catch (error) {
      console.error('getMyNotifications error:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  },

  // GET /api/notifications/unread-count
  async getUnreadCount(req, res) {
    try {
      const count = await NotificationModel.getUnreadCount(req.user.userId);
      return res.status(200).json({
        success: true,
        unread_count: count
      });
    } catch (error) {
      console.error('getUnreadCount error:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  },

  // PATCH /api/notifications/:id/read
  async markAsRead(req, res) {
    try {
      const notification = await NotificationModel.markAsRead(
        req.params.id,
        req.user.userId
      );

      if (!notification) {
        return res.status(404).json({
          success: false,
          message: 'Notification not found'
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Notification marked as read',
        data: notification
      });

    } catch (error) {
      console.error('markAsRead error:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  },

  // PATCH /api/notifications/mark-all-read
  async markAllAsRead(req, res) {
    try {
      const count = await NotificationModel.markAllAsRead(req.user.userId);
      return res.status(200).json({
        success: true,
        message: `${count} notifications marked as read`
      });
    } catch (error) {
      console.error('markAllAsRead error:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  },

  // DELETE /api/notifications/:id
  async deleteNotification(req, res) {
    try {
      const deleted = await NotificationModel.delete(
        req.params.id,
        req.user.userId
      );

      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: 'Notification not found'
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Notification deleted'
      });

    } catch (error) {
      console.error('deleteNotification error:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  },

  // GET /api/notifications/health
  health(req, res) {
    return res.status(200).json({
      success: true,
      service: 'notification-service',
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    });
  }
};

module.exports = NotificationController;
