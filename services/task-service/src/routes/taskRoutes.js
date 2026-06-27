const express = require('express');
const router  = express.Router();
const TaskController = require('../controllers/taskController');
const { verifyToken } = require('../middleware/auth');

router.get('/health',          TaskController.health);
router.post('/',               verifyToken, TaskController.createTask);
router.get('/',                verifyToken, TaskController.getAllTasks);
router.get('/:id',             verifyToken, TaskController.getTaskById);
router.put('/:id',             verifyToken, TaskController.updateTask);
router.patch('/:id/status',    verifyToken, TaskController.updateStatus);
router.delete('/:id',          verifyToken, TaskController.deleteTask);

module.exports = router;
