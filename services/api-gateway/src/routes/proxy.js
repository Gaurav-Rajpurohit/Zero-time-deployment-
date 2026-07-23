const express = require('express');
const axios   = require('axios');
const SERVICES = require('../config/services');
const { verifyToken } = require('../middleware/auth');

// Simple proxy function using axios instead of http-proxy-middleware
const proxyRequest = (serviceUrl) => async (req, res) => {
  try {
    const url    = `${serviceUrl}${req.originalUrl}`;
    const method = req.method.toLowerCase();

    console.log(`→ ${req.method} ${req.originalUrl} → ${url}`);

    const response = await axios({
      method,
      url,
      data:    req.body,
      headers: {
        'Content-Type':  'application/json',
        'Authorization': req.headers.authorization || '',
        'x-user-id':     req.headers['x-user-id'] || '',
        'x-user-email':  req.headers['x-user-email'] || '',
        'x-user-role':   req.headers['x-user-role'] || '',
      },
      timeout: 10000,
      validateStatus: () => true // Don't throw on any status code
    });

    // Forward the exact status and response from the service
    return res.status(response.status).json(response.data);

  } catch (error) {
    console.error(`Proxy error:`, error.message);
    return res.status(503).json({
      success: false,
      message: 'Service temporarily unavailable',
      error:   error.message
    });
  }
};

const setupProxyRoutes = (app) => {
  // ── AUTH — public, no token needed ───────────────────────
  app.use('/api/auth', proxyRequest(SERVICES.auth.url));

  // ── PROTECTED routes — verify token first ────────────────
  app.use('/api/users',
    verifyToken,
    proxyRequest(SERVICES.user.url)
  );

  app.use('/api/tasks',
    verifyToken,
    proxyRequest(SERVICES.task.url)
  );

  app.use('/api/notifications',
    verifyToken,
    proxyRequest(SERVICES.notification.url)
  );
};

module.exports = { setupProxyRoutes };
