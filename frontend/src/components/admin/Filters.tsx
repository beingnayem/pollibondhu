
export interface FilterOption {
  label: string;
  value: string;
}

interface FiltersProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  className?: string;
}

export function Filters({
  label,
  value,
  onChange,
  options,
  className = '',
}: FiltersProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }} className={`filter-control ${className}`.trim()}>
      {label && (
        <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {label}
        </label>
      )}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          height: '42px',
          padding: '0 2.5rem 0 0.875rem',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--surface-border)',
          outline: 'none',
          fontSize: '0.875rem',
          lineHeight: '1',
          backgroundColor: 'var(--surface)',
          color: 'var(--text-primary)',
          cursor: 'pointer',
          minWidth: '160px',
          boxSizing: 'border-box'
        }}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
