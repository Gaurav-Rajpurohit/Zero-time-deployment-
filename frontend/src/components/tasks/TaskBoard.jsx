import { useState, useEffect } from 'react';
import TaskColumn from './TaskColumn';
import CreateTaskModal from './CreateTaskModal';
import Button from '../ui/Button';
import API from '../../api/axios';
import toast from 'react-hot-toast';

const TaskBoard = () => {
  const [tasks, setTasks]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [showModal, setShowModal] = useState(false);

  const fetchTasks = async () => {
    try {
      const res = await API.get('/api/tasks');
      setTasks(res.data.data || []);
    } catch { toast.error('Failed to load tasks'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchTasks(); }, []);

  const byStatus = {
    'todo':        tasks.filter(t => t.status === 'todo'),
    'in-progress': tasks.filter(t => t.status === 'in-progress'),
    'done':        tasks.filter(t => t.status === 'done'),
  };

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '400px', color: 'var(--text-muted)' }}>Loading tasks...</div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h2 style={{ fontSize: '22px', fontWeight: 700 }}>My Tasks</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '4px' }}>
            {tasks.length} total · {byStatus['in-progress'].length} in progress
          </p>
        </div>
        <Button onClick={() => setShowModal(true)}>✨ New Task</Button>
      </div>
      <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', paddingBottom: '16px' }}>
        {Object.entries(byStatus).map(([status, statusTasks]) => (
          <TaskColumn key={status} status={status} tasks={statusTasks} onUpdate={fetchTasks} onDelete={fetchTasks} />
        ))}
      </div>
      <CreateTaskModal isOpen={showModal} onClose={() => setShowModal(false)} onCreated={fetchTasks} />
    </div>
  );
};
export default TaskBoard;
