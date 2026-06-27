const express = require('express');
const cors    = require('cors');
const helmet  = require('helmet');
const morgan  = require('morgan');
require('dotenv').config();

const taskRoutes = require('./routes/taskRoutes');
const TaskModel  = require('./models/taskModel');

const app  = express();
const PORT = process.env.PORT || 5003;

app.use(helmet());
app.use(cors({ origin: ['http://localhost:3000', 'http://localhost:3001'], credentials: true }));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api/tasks', taskRoutes);

app.get('/', (req, res) => {
  res.json({ service: 'task-service', version: '1.0.0', status: 'running' });
});

app.use('*', (req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.originalUrl} not found` });
});

async function startServer() {
  try {
    await TaskModel.createTable();
    app.listen(PORT, () => {
      console.log('─────────────────────────────────────');
      console.log(`🚀 Task Service running on port ${PORT}`);
      console.log(`📍 Environment: ${process.env.NODE_ENV}`);
      console.log(`🏥 Health: http://localhost:${PORT}/api/tasks/health`);
      console.log('─────────────────────────────────────');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
