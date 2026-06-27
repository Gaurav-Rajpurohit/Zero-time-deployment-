// auth.js — JWT verification middleware
// Every service independently verifies JWT tokens
// They do NOT call Auth Service for every request
// Why? Because calling Auth Service adds network latency
// The JWT_SECRET is shared across all services via environment variables
// If token signature matches → user is authentic

const jwt = require('jsonwebtoken');

// We need to install jsonwebtoken here too
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. No token provided.'
    });
  }

  const token = authHeader.substring(7);

  try {
    // Verify token using same secret as Auth Service
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach user info to request object
    // Now any controller can access req.user
    req.user = decoded;
    next(); // Continue to the actual route handler

  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired. Please login again.'
      });
    }
    return res.status(401).json({
      success: false,
      message: 'Invalid token.'
    });
  }
};

module.exports = { verifyToken };
