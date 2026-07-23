import { useState } from 'react';
import API from '../../api/axios';
import toast from 'react-hot-toast';

const PRIORITY = {
  high:   { bg: '#450a0a', color: '#fca5a5', label: '🔴 High' },
  medium: { bg: '#451a03', color: '#fcd34d', label: '🟡 Medium' },
  low:    { bg: '#052e16', color: '#86efac', label: '🟢 Low' },
};

const TaskCard = ({ task, onUpdate, onDelete }) => {
  const [updating, setUpdating] = useState(false);
  const p = PRIORITY[task.priority] || PRIORITY.medium;

  const changeStatus = async (status) => {
    setUpdating(true);
    try {
      await API.patch(`/api/tasks/${task.id}/status`, { status });
      toast.success(`Moved to ${status}`);
      onUpdate();
    } catch { toast.error('Failed to update'); }
    finally { setUpdating(false); }
  };

  const deleteTask = async () => {
    if (!confirm('Delete this task?')) return;
    try {
      await API.delete(`/api/tasks/${task.id}`);
      toast.success('Deleted'); onDelete();
    } catch { toast.error('Failed to delete'); }
  };

  return (
    <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '10px', padding: '14px', marginBottom: '10px' }}>
      <p style={{ fontWeight: 600, fontSize: '14px', marginBottom: '8px' }}>{task.title}</p>
      {task.description && <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginBottom: '10px' }}>{task.description}</p>}
      <span style={{ display: 'inline-block', background: p.bg, color: p.color, fontSize: '11px', fontWeight: 600, padding: '2px 8px', borderRadius: '999px', marginBottom: '10px' }}>
        {p.label}
      </span>
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
        {['todo','in-progress','done'].filter(s => s !== task.status).map(s => (
          <button key={s} onClick={() => changeStatus(s)} disabled={updating}
            style={{ fontSize: '11px', padding: '3px 8px', borderRadius: '6px', border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer' }}>
            → {s}
          </button>
        ))}
        <button onClick={deleteTask}
          style={{ fontSize: '11px', padding: '3px 8px', borderRadius: '6px', border: '1px solid #450a0a', background: 'transparent', color: '#fca5a5', cursor: 'pointer', marginLeft: 'auto' }}>
          🗑
        </button>
      </div>
      <p style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '8px' }}>
        {new Date(task.created_at).toLocaleDateString()}
      </p>
    </div>
  );
};
export default TaskCard;
