const pool = require('../config/db');

const NotificationModel = {

  async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS notifications (
        id          SERIAL PRIMARY KEY,
        user_id     INTEGER NOT NULL,
        type        VARCHAR(50) NOT NULL,
        title       VARCHAR(255) NOT NULL,
        message     TEXT NOT NULL,
        is_read     BOOLEAN DEFAULT false,
        metadata    JSONB DEFAULT '{}',
        created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_notifications_user
        ON notifications(user_id);

      CREATE INDEX IF NOT EXISTS idx_notifications_read
        ON notifications(is_read);
    `;
    await pool.query(query);
    console.log('✅ Notifications table ready');
  },

  // Create a notification — called by other services
  async create({ user_id, type, title, message, metadata = {} }) {
    const result = await pool.query(
      `INSERT INTO notifications (user_id, type, title, message, metadata)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [user_id, type, title, message, JSON.stringify(metadata)]
    );
    return result.rows[0];
  },

  // Get all notifications for a user
  async findByUserId(userId) {
    const result = await pool.query(
      `SELECT * FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [userId]
    );
    return result.rows;
  },

  // Get unread count — used for badge in React UI
  async getUnreadCount(userId) {
    const result = await pool.query(
      `SELECT COUNT(*) as count FROM notifications
       WHERE user_id = $1 AND is_read = false`,
      [userId]
    );
    return parseInt(result.rows[0].count);
  },

  // Mark single notification as read
  async markAsRead(id, userId) {
    const result = await pool.query(
      `UPDATE notifications
       SET is_read = true
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [id, userId]
    );
    return result.rows[0];
  },

  // Mark ALL notifications as read
  async markAllAsRead(userId) {
    const result = await pool.query(
      `UPDATE notifications
       SET is_read = true
       WHERE user_id = $1 AND is_read = false
       RETURNING id`,
      [userId]
    );
    return result.rowCount;
  },

  // Delete a notification
  async delete(id, userId) {
    const result = await pool.query(
      `DELETE FROM notifications
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, userId]
    );
    return result.rows[0];
  }
};

module.exports = NotificationModel;
