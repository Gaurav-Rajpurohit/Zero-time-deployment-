const TaskModel = require('../models/taskModel');

const TaskController = {

  async createTask(req, res) {
    try {
      const { title, description, priority, due_date } = req.body;
      if (!title || title.trim() === '') {
        return res.status(400).json({ success: false, message: 'Task title is required' });
      }
      const task = await TaskModel.create({
        title: title.trim(), description, priority, due_date,
        owner_id: req.user.userId
      });
      return res.status(201).json({ success: true, message: 'Task created', data: task });
    } catch (error) {
      console.error('createTask error:', error.message);
      return res.status(500).json({ success: false, message: 'Internal server error' });
    }
  },

  async getAllTasks(req, res) {
    try {
      const tasks = await TaskModel.findAllByOwner(req.user.userId);
      return res.status(200).json({ success: true, count: tasks.length, data: tasks });
    } catch (error) {
      console.error('getAllTasks error:', error.message);
      return res.status(500).json({ success: false, message: 'Internal server error' });
    }
  },

  async getTaskById(req, res) {
    try {
      const task = await TaskModel.findById(req.params.id, req.user.userId);
      if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
      return res.status(200).json({ success: true, data: task });
    } catch (error) {
      console.error('getTaskById error:', error.message);
      return res.status(500).json({ success: false, message: 'Internal server error' });
    }
  },

  async updateTask(req, res) {
    try {
      const { title, description, priority, due_date } = req.body;
      const task = await TaskModel.update(req.params.id, req.user.userId,
        { title, description, priority, due_date });
      if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
      return res.status(200).json({ success: true, message: 'Task updated', data: task });
    } catch (error) {
      console.error('updateTask error:', error.message);
      return res.status(500).json({ success: false, message: 'Internal server error' });
    }
  },

  async updateStatus(req, res) {
    try {
      const { status } = req.body;
      const valid = ['todo', 'in-progress', 'done'];
      if (!valid.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Status must be one of: ${valid.join(', ')}`
        });
      }
      const task = await TaskModel.updateStatus(req.params.id, req.user.userId, status);
      if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
      return res.status(200).json({ success: true, message: `Task marked as ${status}`, data: task });
    } catch (error) {
      console.error('updateStatus error:', error.message);
      return res.status(500).json({ success: false, message: 'Internal server error' });
    }
  },

  async deleteTask(req, res) {
    try {
      const deleted = await TaskModel.delete(req.params.id, req.user.userId);
      if (!deleted) return res.status(404).json({ success: false, message: 'Task not found' });
      return res.status(200).json({ success: true, message: 'Task deleted' });
    } catch (error) {
      console.error('deleteTask error:', error.message);
      return res.status(500).json({ success: false, message: 'Internal server error' });
    }
  },

  health(req, res) {
    return res.status(200).json({
      success: true, service: 'task-service',
      status: 'healthy', timestamp: new Date().toISOString(),
      uptime: process.uptime()
    });
  }
};

module.exports = TaskController;
