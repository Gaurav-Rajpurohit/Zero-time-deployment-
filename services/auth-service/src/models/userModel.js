// userModel.js — All database queries for users
// We keep ALL SQL here, not in controllers.
// Why? If database changes, we only update models.
// Controllers should never know about SQL.

const pool = require('../config/db');

const UserModel = {

  // Create the users table if it doesn't exist
  // This runs on every startup — safe because of IF NOT EXISTS
  async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS users (
        id          SERIAL PRIMARY KEY,
        name        VARCHAR(100) NOT NULL,
        email       VARCHAR(255) UNIQUE NOT NULL,
        password    VARCHAR(255) NOT NULL,
        role        VARCHAR(20) DEFAULT 'user',
        created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await pool.query(query);
    console.log('✅ Users table ready');
  },

  // Find user by email — used during login
  async findByEmail(email) {
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]  // $1 = parameterized query, prevents SQL injection
    );
    return result.rows[0]; // Returns undefined if not found
  },

  // Find user by ID — used for token verification
  async findById(id) {
    const result = await pool.query(
      'SELECT id, name, email, role, created_at FROM users WHERE id = $1',
      [id]
      // Note: we do NOT select password here — never expose it
    );
    return result.rows[0];
  },

  // Create new user — used during registration
  async create({ name, email, password }) {
    const result = await pool.query(
      `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, role, created_at`,
      [name, email, password]
    );
    return result.rows[0];
  },

  // Check if email already exists
  async emailExists(email) {
    const result = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );
    return result.rows.length > 0;
  }
};

module.exports = UserModel;
