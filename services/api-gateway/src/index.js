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

// ─── CORS must be FIRST before everything ────────────────
const corsOptions = {
  origin: function(origin, callback) {
    // Allow requests with no origin (curl, Postman)
    if (!origin) return callback(null, true);
    const allowed = [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:3001'
    ];
    if (allowed.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'x-user-id',
    'x-user-email',
    'x-user-role'
  ],
  optionsSuccessStatus: 200
};

// Handle preflight for ALL routes
app.options('*', cors(corsOptions));

// Apply CORS to all routes
app.use(cors(corsOptions));

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(morgan('dev'));
app.use(express.json());
app.use(rateLimiter(200, 60000));

// ─── Gateway Info ─────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    service: 'api-gateway',
    version: '1.0.0',
    status:  'running'
  });
});

// ─── Gateway Health ───────────────────────────────────────
app.get('/health', async (req, res) => {
  const checks = await Promise.allSettled([
    axios.get(`${SERVICES.auth.url}/api/auth/health`,                  { timeout: 3000 }),
    axios.get(`${SERVICES.user.url}/api/users/health`,                 { timeout: 3000 }),
    axios.get(`${SERVICES.task.url}/api/tasks/health`,                 { timeout: 3000 }),
    axios.get(`${SERVICES.notification.url}/api/notifications/health`, { timeout: 3000 })
  ]);

  const results = {
    'auth-service':         checks[0].status === 'fulfilled' ? 'healthy' : 'unhealthy',
    'user-service':         checks[1].status === 'fulfilled' ? 'healthy' : 'unhealthy',
    'task-service':         checks[2].status === 'fulfilled' ? 'healthy' : 'unhealthy',
    'notification-service': checks[3].status === 'fulfilled' ? 'healthy' : 'unhealthy',
  };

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

// ─── Proxy Routes ─────────────────────────────────────────
setupProxyRoutes(app);

// ─── 404 ──────────────────────────────────────────────────
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`
  });
});

app.listen(PORT, () => {
  console.log('══════════════════════════════════════════');
  console.log(`🌐 API Gateway running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV}`);
  console.log(`🏥 Health: http://localhost:${PORT}/health`);
  console.log('══════════════════════════════════════════');
});
