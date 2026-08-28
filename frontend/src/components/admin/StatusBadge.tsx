
export type StatusType = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

interface StatusBadgeProps {
  status: string;
  type?: StatusType;
  className?: string;
}

export function StatusBadge({
  status,
  type = 'neutral',
  className = '',
}: StatusBadgeProps) {
  const badgeClassMap = {
    success: 'badge-success',
    warning: 'badge-warning',
    danger: 'badge-danger',
    info: 'badge-info',
    neutral: '',
  };

  const selectedClass = badgeClassMap[type] || '';

  return (
    <span
      className={`badge ${selectedClass} ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        fontWeight: 600,
        fontSize: '0.75rem',
        padding: '0.25rem 0.625rem',
        borderRadius: 'var(--radius-full)'
      }}
    >
      {status}
    </span>
  );
}
