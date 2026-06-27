const pool = require('../config/db');

const TaskModel = {

  async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS tasks (
        id           SERIAL PRIMARY KEY,
        title        VARCHAR(255) NOT NULL,
        description  TEXT DEFAULT '',
        status       VARCHAR(20) DEFAULT 'todo'
                     CHECK (status IN ('todo', 'in-progress', 'done')),
        priority     VARCHAR(10) DEFAULT 'medium'
                     CHECK (priority IN ('low', 'medium', 'high')),
        owner_id     INTEGER NOT NULL,
        due_date     TIMESTAMP,
        created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_tasks_owner ON tasks(owner_id);
      CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
    `;
    await pool.query(query);
    console.log('✅ Tasks table ready');
  },

  async create({ title, description, priority, due_date, owner_id }) {
    const result = await pool.query(
      `INSERT INTO tasks (title, description, priority, due_date, owner_id)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [title, description || '', priority || 'medium', due_date || null, owner_id]
    );
    return result.rows[0];
  },

  async findAllByOwner(ownerId) {
    const result = await pool.query(
      'SELECT * FROM tasks WHERE owner_id = $1 ORDER BY created_at DESC',
      [ownerId]
    );
    return result.rows;
  },

  async findById(id, ownerId) {
    const result = await pool.query(
      'SELECT * FROM tasks WHERE id = $1 AND owner_id = $2',
      [id, ownerId]
    );
    return result.rows[0];
  },

  async update(id, ownerId, { title, description, priority, due_date }) {
    const result = await pool.query(
      `UPDATE tasks
       SET title       = COALESCE($1, title),
           description = COALESCE($2, description),
           priority    = COALESCE($3, priority),
           due_date    = COALESCE($4, due_date),
           updated_at  = CURRENT_TIMESTAMP
       WHERE id = $5 AND owner_id = $6 RETURNING *`,
      [title, description, priority, due_date, id, ownerId]
    );
    return result.rows[0];
  },

  async updateStatus(id, ownerId, status) {
    const result = await pool.query(
      `UPDATE tasks SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND owner_id = $3 RETURNING *`,
      [status, id, ownerId]
    );
    return result.rows[0];
  },

  async delete(id, ownerId) {
    const result = await pool.query(
      'DELETE FROM tasks WHERE id = $1 AND owner_id = $2 RETURNING id',
      [id, ownerId]
    );
    return result.rows[0];
  }
};

module.exports = TaskModel;
