// index.js — Application entry point
// This file ONLY sets up Express and starts the server
// All business logic lives in controllers and models

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const UserModel = require('./models/userModel');

const app = express();
const PORT = process.env.PORT || 5001;

// ─── Middleware ───────────────────────────────────────────
// helmet: Adds security headers automatically
app.use(helmet());

// cors: Allows React (different port) to call this service
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true
}));

// morgan: Logs every request → useful for debugging
// Format: "POST /api/auth/login 200 45ms"
app.use(morgan('dev'));

// Parse JSON request bodies
app.use(express.json());

// Parse URL-encoded bodies (form submissions)
app.use(express.urlencoded({ extended: true }));

// ─── Routes ──────────────────────────────────────────────
app.use('/api/auth', authRoutes);

// ─── Root endpoint ────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    service: 'auth-service',
    version: '1.0.0',
    status: 'running',
    endpoints: [
      'POST /api/auth/register',
      'POST /api/auth/login',
      'GET  /api/auth/verify',
      'GET  /api/auth/health'
    ]
  });
});

// ─── 404 Handler ─────────────────────────────────────────
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`
  });
});

// ─── Global Error Handler ─────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({
    success: false,
    message: 'Something went wrong'
  });
});

// ─── Start Server ─────────────────────────────────────────
async function startServer() {
  try {
    // Initialize database table before accepting requests
    await UserModel.createTable();

    app.listen(PORT, () => {
      console.log('─────────────────────────────────────');
      console.log(`🚀 Auth Service running on port ${PORT}`);
      console.log(`📍 Environment: ${process.env.NODE_ENV}`);
      console.log(`🏥 Health: http://localhost:${PORT}/api/auth/health`);
      console.log('─────────────────────────────────────');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
