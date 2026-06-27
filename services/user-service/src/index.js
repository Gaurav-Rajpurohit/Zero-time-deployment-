const express = require('express');
const cors    = require('cors');
const helmet  = require('helmet');
const morgan  = require('morgan');
require('dotenv').config();

const userRoutes = require('./routes/userRoutes');
const UserModel  = require('./models/userModel');

const app  = express();
const PORT = process.env.PORT || 5002;

app.use(helmet());
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/users', userRoutes);

app.get('/', (req, res) => {
  res.json({
    service: 'user-service',
    version: '1.0.0',
    status:  'running',
    endpoints: [
      'GET  /api/users/health',
      'GET  /api/users/profile',
      'PUT  /api/users/profile',
      'POST /api/users/sync',
      'GET  /api/users/all'
    ]
  });
});

app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`
  });
});

async function startServer() {
  try {
    await UserModel.createTable();
    app.listen(PORT, () => {
      console.log('─────────────────────────────────────');
      console.log(`🚀 User Service running on port ${PORT}`);
      console.log(`📍 Environment: ${process.env.NODE_ENV}`);
      console.log(`🏥 Health: http://localhost:${PORT}/api/users/health`);
      console.log('─────────────────────────────────────');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
