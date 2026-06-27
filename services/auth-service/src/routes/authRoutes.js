// authRoutes.js — Maps URLs to controller functions
// Routes are ONLY responsible for: URL + HTTP method → function
// Nothing else

const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/authController');

// Auth routes
router.post('/register', AuthController.register);
router.post('/login',    AuthController.login);
router.get('/verify',   AuthController.verify);

// Health check — Ansible will ping this during deployment
router.get('/health',   AuthController.health);

module.exports = router;
