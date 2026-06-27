// services.js — Central registry of all microservice URLs
// When we switch Blue→Green, only THIS file changes
// That's the power of the API Gateway pattern

require('dotenv').config();

const SERVICES = {
  auth: {
    url:  process.env.AUTH_SERVICE_URL || 'http://localhost:5001',
    name: 'auth-service'
  },
  user: {
    url:  process.env.USER_SERVICE_URL || 'http://localhost:5002',
    name: 'user-service'
  },
  task: {
    url:  process.env.TASK_SERVICE_URL || 'http://localhost:5003',
    name: 'task-service'
  },
  notification: {
    url:  process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:5004',
    name: 'notification-service'
  }
};

module.exports = SERVICES;
