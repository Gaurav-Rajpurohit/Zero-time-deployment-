const UserModel = require('../models/userModel');

const UserController = {

  // GET /api/users/profile
  async getMyProfile(req, res) {
    try {
      // req.user comes from JWT middleware
      const profile = await UserModel.findByAuthId(req.user.userId);

      if (!profile) {
        // Profile doesn't exist yet — create it automatically
        const newProfile = await UserModel.createProfile({
          authId: req.user.userId,
          name:   req.user.email.split('@')[0], // temporary name
          email:  req.user.email
        });
        return res.status(200).json({
          success: true,
          data: newProfile
        });
      }

      return res.status(200).json({
        success: true,
        data: profile
      });

    } catch (error) {
      console.error('getMyProfile error:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  },

  // PUT /api/users/profile
  async updateMyProfile(req, res) {
    try {
      const { name, bio, avatar_url } = req.body;

      const updated = await UserModel.updateProfile(
        req.user.userId,
        { name, bio, avatar_url }
      );

      if (!updated) {
        return res.status(404).json({
          success: false,
          message: 'Profile not found. Please fetch your profile first.'
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        data: updated
      });

    } catch (error) {
      console.error('updateMyProfile error:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  },

  // POST /api/users/sync
  // Called internally when a new user registers via Auth Service
  async syncUser(req, res) {
    try {
      const { authId, name, email } = req.body;

      const profile = await UserModel.createProfile({ authId, name, email });

      return res.status(201).json({
        success: true,
        message: 'User profile synced',
        data: profile
      });

    } catch (error) {
      console.error('syncUser error:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  },

  // GET /api/users/all
  async getAllUsers(req, res) {
    try {
      const users = await UserModel.getAllUsers();
      return res.status(200).json({
        success: true,
        count: users.length,
        data: users
      });
    } catch (error) {
      console.error('getAllUsers error:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  },

  // GET /api/users/health
  health(req, res) {
    return res.status(200).json({
      success: true,
      service: 'user-service',
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    });
  }
};

module.exports = UserController;
