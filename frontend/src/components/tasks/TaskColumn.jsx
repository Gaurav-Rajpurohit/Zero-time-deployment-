import TaskCard from './TaskCard';

const CONFIG = {
  'todo':        { label: '📝 To Do',       color: 'var(--todo)',       bg: '#1e1b4b' },
  'in-progress': { label: '⚡ In Progress',  color: 'var(--inprogress)', bg: '#1c1403' },
  'done':        { label: '✅ Done',         color: 'var(--done)',       bg: '#022c22' },
};

const TaskColumn = ({ status, tasks, onUpdate, onDelete }) => {
  const c = CONFIG[status];
  return (
    <div style={{ flex: 1, minWidth: '280px', background: 'var(--bg-card)', borderRadius: '12px', border: '1px solid var(--border)', overflow: 'hidden' }}>
      <div style={{ padding: '14px 16px', background: c.bg, borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontWeight: 700, fontSize: '14px', color: c.color }}>{c.label}</span>
        <span style={{ background: 'rgba(255,255,255,0.1)', color: c.color, borderRadius: '999px', padding: '2px 10px', fontSize: '12px', fontWeight: 700 }}>{tasks.length}</span>
      </div>
      <div style={{ padding: '12px', minHeight: '200px', maxHeight: 'calc(100vh - 280px)', overflowY: 'auto' }}>
        {tasks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)', fontSize: '13px' }}>
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>{status === 'todo' ? '📋' : status === 'in-progress' ? '⚡' : '🎉'}</div>
            No tasks here
          </div>
        ) : tasks.map(task => <TaskCard key={task.id} task={task} onUpdate={onUpdate} onDelete={onDelete} />)}
      </div>
    </div>
  );
};
export default TaskColumn;
