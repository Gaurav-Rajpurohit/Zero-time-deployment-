const Button = ({ children, onClick, type = 'button', variant = 'primary', disabled = false, fullWidth = false, size = 'md' }) => {
  const styles = {
    primary: { background: 'var(--primary)', color: '#fff' },
    success: { background: 'var(--success)', color: '#fff' },
    danger:  { background: 'var(--danger)',  color: '#fff' },
    ghost:   { background: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border)' },
  };
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      style={{
        ...styles[variant],
        padding: size === 'sm' ? '6px 12px' : '10px 20px',
        fontSize: size === 'sm' ? '13px' : '14px',
        borderRadius: '8px', fontWeight: 500,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        width: fullWidth ? '100%' : 'auto',
        display: 'inline-flex', alignItems: 'center', gap: '8px',
        border: styles[variant].border || 'none', transition: 'all 0.2s'
      }}>
      {children}
    </button>
  );
};
export default Button;
