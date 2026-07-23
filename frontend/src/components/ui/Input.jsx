const Input = ({ label, type = 'text', value, onChange, placeholder, required = false, error }) => (
  <div style={{ marginBottom: '16px' }}>
    {label && (
      <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 500, color: 'var(--text-muted)' }}>
        {label} {required && <span style={{ color: 'var(--danger)' }}>*</span>}
      </label>
    )}
    <input type={type} value={value} onChange={onChange} placeholder={placeholder} required={required}
      style={{
        width: '100%', padding: '10px 14px',
        background: 'var(--bg)', border: `1px solid ${error ? 'var(--danger)' : 'var(--border)'}`,
        borderRadius: '8px', color: 'var(--text)', fontSize: '14px', outline: 'none'
      }} />
    {error && <p style={{ color: 'var(--danger)', fontSize: '12px', marginTop: '4px' }}>{error}</p>}
  </div>
);
export default Input;
