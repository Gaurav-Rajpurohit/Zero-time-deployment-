const pool = require('../config/db');

const UserModel = {

  async createTable() {
    // This table mirrors basic user info from Auth Service
    // Why duplicate? Because User Service owns PROFILE data
    // Auth Service owns CREDENTIALS data
    // They are different concerns
    const query = `
      CREATE TABLE IF NOT EXISTS user_profiles (
        id          SERIAL PRIMARY KEY,
        auth_id     INTEGER UNIQUE NOT NULL,
        name        VARCHAR(100) NOT NULL,
        email       VARCHAR(255) UNIQUE NOT NULL,
        bio         TEXT DEFAULT '',
        avatar_url  VARCHAR(500) DEFAULT '',
        created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await pool.query(query);
    console.log('✅ User profiles table ready');
  },

  // Called after successful registration in Auth Service
  async createProfile({ authId, name, email }) {
    const result = await pool.query(
      `INSERT INTO user_profiles (auth_id, name, email)
       VALUES ($1, $2, $3)
       ON CONFLICT (auth_id) DO NOTHING
       RETURNING *`,
      [authId, name, email]
    );
    return result.rows[0];
  },

  async findByAuthId(authId) {
    const result = await pool.query(
      'SELECT * FROM user_profiles WHERE auth_id = $1',
      [authId]
    );
    return result.rows[0];
  },

  async updateProfile(authId, { name, bio, avatar_url }) {
    const result = await pool.query(
      `UPDATE user_profiles
       SET name = COALESCE($1, name),
           bio  = COALESCE($2, bio),
           avatar_url = COALESCE($3, avatar_url),
           updated_at = CURRENT_TIMESTAMP
       WHERE auth_id = $4
       RETURNING *`,
      // COALESCE = use new value if provided, else keep existing
      [name, bio, avatar_url, authId]
    );
    return result.rows[0];
  },

  async getAllUsers() {
    const result = await pool.query(
      'SELECT id, auth_id, name, email, bio, avatar_url, created_at FROM user_profiles ORDER BY created_at DESC'
    );
    return result.rows;
  }
};

module.exports = UserModel;
