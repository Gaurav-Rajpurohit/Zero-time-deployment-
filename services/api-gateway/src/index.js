const express = require('express');
const cors    = require('cors');
const helmet  = require('helmet');
const morgan  = require('morgan');
const axios   = require('axios');
require('dotenv').config();

const { setupProxyRoutes } = require('./routes/proxy');
const { rateLimiter }      = require('./middleware/auth');
const SERVICES             = require('./config/services');

const app  = express();
const PORT = process.env.PORT || 5000;

// ─── Security & Middleware ────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(morgan('dev'));
app.use(express.json());

// Rate limiting — 200 requests per minute per IP
app.use(rateLimiter(200, 60000));

// ─── Gateway Info Endpoint ────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    service: 'api-gateway',
    version: '1.0.0',
    status:  'running',
    routes: {
      auth:          '/api/auth/*',
      users:         '/api/users/*',
      tasks:         '/api/tasks/*',
      notifications: '/api/notifications/*'
    }
  });
});

// ─── Gateway Health Check ─────────────────────────────────
// Checks ALL services and reports their status
app.get('/health', async (req, res) => {
  const serviceChecks = await Promise.allSettled([
    axios.get(`${SERVICES.auth.url}/api/auth/health`,         { timeout: 3000 }),
    axios.get(`${SERVICES.user.url}/api/users/health`,        { timeout: 3000 }),
    axios.get(`${SERVICES.task.url}/api/tasks/health`,        { timeout: 3000 }),
    axios.get(`${SERVICES.notification.url}/api/notifications/health`, { timeout: 3000 })
  ]);

  const results = {
    'auth-service':         serviceChecks[0].status === 'fulfilled' ? 'healthy' : 'unhealthy',
    'user-service':         serviceChecks[1].status === 'fulfilled' ? 'healthy' : 'unhealthy',
    'task-service':         serviceChecks[2].status === 'fulfilled' ? 'healthy' : 'unhealthy',
    'notification-service': serviceChecks[3].status === 'fulfilled' ? 'healthy' : 'unhealthy',
  };

  // Gateway is unhealthy if ANY service is down
  const allHealthy = Object.values(results).every(s => s === 'healthy');

  return res.status(allHealthy ? 200 : 503).json({
    success: allHealthy,
    service: 'api-gateway',
    status:  allHealthy ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    services: results
  });
});

// ─── Setup Proxy Routes ───────────────────────────────────
setupProxyRoutes(app);

// ─── 404 Handler ─────────────────────────────────────────
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found on gateway`
  });
});

// ─── Start Gateway ────────────────────────────────────────
app.listen(PORT, () => {
  console.log('══════════════════════════════════════════');
  console.log(`🌐 API Gateway running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV}`);
  console.log(`🏥 Health: http://localhost:${PORT}/health`);
  console.log('══════════════════════════════════════════');
  console.log('Routing:');
  console.log(`  /api/auth/*          → ${SERVICES.auth.url}`);
  console.log(`  /api/users/*         → ${SERVICES.user.url}`);
  console.log(`  /api/tasks/*         → ${SERVICES.task.url}`);
  console.log(`  /api/notifications/* → ${SERVICES.notification.url}`);
  console.log('══════════════════════════════════════════');
});
