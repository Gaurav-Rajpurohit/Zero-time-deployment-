const jwt = require('jsonwebtoken');
require('dotenv').config();

// Gateway verifies JWT before forwarding to services
// If invalid → reject immediately, don't waste service resources
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. Please login first.'
    });
  }

  const token = authHeader.substring(7);

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    // Forward user info to services via headers
    req.headers['x-user-id']    = decoded.userId;
    req.headers['x-user-email'] = decoded.email;
    req.headers['x-user-role']  = decoded.role;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session expired. Please login again.'
      });
    }
    return res.status(401).json({
      success: false,
      message: 'Invalid token.'
    });
  }
};

// Rate limiting middleware — prevent abuse
// Simple in-memory implementation
// Production: use Redis-based rate limiter
const requestCounts = new Map();

const rateLimiter = (maxRequests = 100, windowMs = 60000) => {
  return (req, res, next) => {
    const ip  = req.ip;
    const now = Date.now();

    if (!requestCounts.has(ip)) {
      requestCounts.set(ip, { count: 1, startTime: now });
      return next();
    }

    const data = requestCounts.get(ip);

    // Reset window if expired
    if (now - data.startTime > windowMs) {
      requestCounts.set(ip, { count: 1, startTime: now });
      return next();
    }

    // Increment count
    data.count++;

    if (data.count > maxRequests) {
      return res.status(429).json({
        success: false,
        message: 'Too many requests. Please slow down.'
      });
    }

    next();
  };
};

module.exports = { verifyToken, rateLimiter };
