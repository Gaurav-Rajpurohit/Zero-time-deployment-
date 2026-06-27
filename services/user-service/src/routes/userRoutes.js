const express = require('express');
const router  = express.Router();
const UserController = require('../controllers/userController');
const { verifyToken } = require('../middleware/auth');

// Health check — NO auth required
// Ansible must be able to check health without a token
router.get('/health', UserController.health);

// Internal sync endpoint — called by API Gateway after registration
router.post('/sync', UserController.syncUser);

// Protected routes — require valid JWT
router.get('/profile',    verifyToken, UserController.getMyProfile);
router.put('/profile',    verifyToken, UserController.updateMyProfile);
router.get('/all',        verifyToken, UserController.getAllUsers);

module.exports = router;
