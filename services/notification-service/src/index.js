const express = require('express');
const cors    = require('cors');
const helmet  = require('helmet');
const morgan  = require('morgan');
require('dotenv').config();

const notificationRoutes = require('./routes/notificationRoutes');
const NotificationModel  = require('./models/notificationModel');

const app  = express();
const PORT = process.env.PORT || 5004;

app.use(helmet());
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/notifications', notificationRoutes);

app.get('/', (req, res) => {
  res.json({
    service: 'notification-service',
    version: '1.0.0',
    status:  'running',
    endpoints: [
      'GET    /api/notifications/health',
      'POST   /api/notifications/create',
      'GET    /api/notifications',
      'GET    /api/notifications/unread-count',
      'PATCH  /api/notifications/mark-all-read',
      'PATCH  /api/notifications/:id/read',
      'DELETE /api/notifications/:id'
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
    await NotificationModel.createTable();
    app.listen(PORT, () => {
      console.log('─────────────────────────────────────────');
      console.log(`🚀 Notification Service running on port ${PORT}`);
      console.log(`📍 Environment: ${process.env.NODE_ENV}`);
      console.log(`🏥 Health: http://localhost:${PORT}/api/notifications/health`);
      console.log('─────────────────────────────────────────');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
