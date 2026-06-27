// proxy.js — Routes incoming requests to correct microservice
// This is the CORE of the API Gateway

const { createProxyMiddleware } = require('http-proxy-middleware');
const SERVICES = require('../config/services');
const { verifyToken } = require('../middleware/auth');

// Helper to create proxy with error handling
const createProxy = (target, pathRewrite) => {
  return createProxyMiddleware({
    target,
    changeOrigin: true,  // Changes host header to target URL
    pathRewrite,
    on: {
      error: (err, req, res) => {
        console.error(`Proxy error to ${target}:`, err.message);
        res.status(503).json({
          success: false,
          message: 'Service temporarily unavailable',
          service: target
        });
      },
      proxyReq: (proxyReq, req) => {
        // Log what we're forwarding
        console.log(`→ Forwarding ${req.method} ${req.path} to ${target}`);
      }
    }
  });
};

// Build all proxy routes
const setupProxyRoutes = (app) => {

  // ── AUTH ROUTES (public — no token required) ──────────────
  app.use('/api/auth',
    createProxy(SERVICES.auth.url)
  );

  // ── USER ROUTES (protected) ───────────────────────────────
  app.use('/api/users',
    verifyToken,
    createProxy(SERVICES.user.url)
  );

  // ── TASK ROUTES (protected) ───────────────────────────────
  app.use('/api/tasks',
    verifyToken,
    createProxy(SERVICES.task.url)
  );

  // ── NOTIFICATION ROUTES (protected) ──────────────────────
  app.use('/api/notifications',
    verifyToken,
    createProxy(SERVICES.notification.url)
  );
};

module.exports = { setupProxyRoutes };
