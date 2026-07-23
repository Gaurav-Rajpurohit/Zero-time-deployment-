import { useState } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Button from '../ui/Button';
import API from '../../api/axios';
import toast from 'react-hot-toast';

const CreateTaskModal = ({ isOpen, onClose, onCreated }) => {
  const [title, setTitle]             = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority]       = useState('medium');
  const [loading, setLoading]         = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) { toast.error('Title is required'); return; }
    setLoading(true);
    try {
      await API.post('/api/tasks', { title, description, priority });
      toast.success('Task created!');
      setTitle(''); setDescription(''); setPriority('medium');
      onCreated(); onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create task');
    } finally { setLoading(false); }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="✨ Create New Task">
      <form onSubmit={handleSubmit}>
        <Input label="Title" value={title} onChange={e => setTitle(e.target.value)} placeholder="What needs to be done?" required />
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 500, color: 'var(--text-muted)' }}>Description</label>
          <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Add more details..." rows={3}
            style={{ width: '100%', padding: '10px 14px', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text)', fontSize: '14px', outline: 'none', resize: 'vertical', fontFamily: 'inherit' }} />
        </div>
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: 500, color: 'var(--text-muted)' }}>Priority</label>
          <div style={{ display: 'flex', gap: '8px' }}>
            {['low','medium','high'].map(p => (
              <button key={p} type="button" onClick={() => setPriority(p)}
                style={{ flex: 1, padding: '8px', borderRadius: '8px', border: `2px solid ${priority === p ? p === 'high' ? '#ef4444' : p === 'medium' ? '#f59e0b' : '#10b981' : 'var(--border)'}`, background: priority === p ? 'rgba(255,255,255,0.05)' : 'transparent', color: priority === p ? p === 'high' ? '#fca5a5' : p === 'medium' ? '#fcd34d' : '#86efac' : 'var(--text-muted)', cursor: 'pointer', fontSize: '13px', fontWeight: 600, textTransform: 'capitalize' }}>
                {p === 'high' ? '🔴' : p === 'medium' ? '🟡' : '🟢'} {p}
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <Button variant="ghost" onClick={onClose} fullWidth>Cancel</Button>
          <Button type="submit" fullWidth disabled={loading}>{loading ? 'Creating...' : '✨ Create Task'}</Button>
        </div>
      </form>
    </Modal>
  );
};
export default CreateTaskModal;
