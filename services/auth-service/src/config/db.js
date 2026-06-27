// db.js — PostgreSQL connection pool
// We use a POOL not a single connection.
// Pool = multiple connections ready to use.
// Why? Because 100 simultaneous requests need 100 connections.
// A single connection would queue them — very slow.

const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  // Maximum connections in pool
  max: 20,
  // Close idle connections after 30 seconds
  idleTimeoutMillis: 30000,
  // Throw error if connection not acquired in 2 seconds
  connectionTimeoutMillis: 2000,
});

// Test connection on startup
pool.on('connect', () => {
  console.log('✅ Connected to PostgreSQL - Auth DB');
});

pool.on('error', (err) => {
  console.error('❌ PostgreSQL pool error:', err.message);
  process.exit(-1);
});

module.exports = pool;
