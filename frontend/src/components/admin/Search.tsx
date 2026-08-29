import { Search as SearchIcon } from 'lucide-react';

interface SearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function Search({
  value,
  onChange,
  placeholder = 'Search records...',
  className = '',
}: SearchProps) {
  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: '340px' }} className={`search-control ${className}`.trim()}>
      <SearchIcon
        size={16}
        style={{
          position: 'absolute',
          left: '0.95rem',
          top: '50%',
          transform: 'translateY(-50%)',
          color: 'var(--text-tertiary)',
          pointerEvents: 'none'
        }}
      />
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: '100%',
          height: '42px',
          padding: '0.625rem 1rem 0.625rem 2.5rem',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--surface-border)',
          outline: 'none',
          fontSize: '0.875rem',
          transition: 'border-color var(--transition-fast)',
          backgroundColor: 'var(--surface)'
        }}
        onFocus={(e) => e.target.style.borderColor = 'var(--primary)'}
        onBlur={(e) => e.target.style.borderColor = 'var(--surface-border)'}
      />
    </div>
  );
}
