// authController.js — Handles register, login, verify
// Controller = receives request, calls model, sends response
// It does NOT contain SQL (that's model's job)
// It does NOT define routes (that's routes' job)

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const UserModel = require('../models/userModel');

const AuthController = {

  // POST /api/auth/register
  async register(req, res) {
    try {
      const { name, email, password } = req.body;

      // 1. Validate input
      if (!name || !email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Name, email and password are required'
        });
      }

      if (password.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Password must be at least 6 characters'
        });
      }

      // 2. Check if email already registered
      const exists = await UserModel.emailExists(email);
      if (exists) {
        return res.status(409).json({
          success: false,
          message: 'Email already registered'
        });
      }

      // 3. Hash password — NEVER store plain text
      // 12 = salt rounds (higher = more secure but slower)
      // 12 rounds takes ~300ms — good balance
      const hashedPassword = await bcrypt.hash(password, 12);

      // 4. Save to database
      const user = await UserModel.create({
        name,
        email,
        password: hashedPassword
      });

      // 5. Create JWT token
      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
      );

      // 6. Send response
      return res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: { user, token }
      });

    } catch (error) {
      console.error('Register error:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  },

  // POST /api/auth/login
  async login(req, res) {
    try {
      const { email, password } = req.body;

      // 1. Validate input
      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Email and password are required'
        });
      }

      // 2. Find user in database
      const user = await UserModel.findByEmail(email);
      if (!user) {
        // IMPORTANT: Same message for wrong email AND wrong password
        // Why? Security — don't tell attacker which one is wrong
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password'
        });
      }

      // 3. Compare password with hash
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password'
        });
      }

      // 4. Create JWT token
      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
      );

      // 5. Remove password from response
      const { password: _, ...userWithoutPassword } = user;

      return res.status(200).json({
        success: true,
        message: 'Login successful',
        data: { user: userWithoutPassword, token }
      });

    } catch (error) {
      console.error('Login error:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  },

  // GET /api/auth/verify
  // Called by API Gateway to verify tokens from other services
  async verify(req, res) {
    try {
      const authHeader = req.headers.authorization;

      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
          success: false,
          message: 'No token provided'
        });
      }

      // Extract token from "Bearer <token>"
      const token = authHeader.substring(7);

      // Verify and decode
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get fresh user data from DB
      const user = await UserModel.findById(decoded.userId);
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'User no longer exists'
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Token is valid',
        data: { user }
      });

    } catch (error) {
      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          message: 'Invalid token'
        });
      }
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Token expired'
        });
      }
      return res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  },

  // GET /health — Required for Blue-Green health checks
  // This is CRITICAL for our deployment framework
  health(req, res) {
    return res.status(200).json({
      success: true,
      service: 'auth-service',
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    });
  }
};

module.exports = AuthController;
