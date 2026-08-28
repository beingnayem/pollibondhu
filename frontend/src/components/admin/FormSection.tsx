import React from 'react';

interface FormSectionProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export function FormSection({
  title,
  description,
  children,
  className = '',
}: FormSectionProps) {
  return (
    <div
      className={`card ${className}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1.5rem',
        border: '1px solid var(--surface-border)',
        padding: '1.75rem',
        backgroundColor: 'var(--surface)'
      }}
    >
      {/* Header Info */}
      <div style={{ borderBottom: '1px solid var(--surface-border)', paddingBottom: '1rem' }}>
        <h4
          style={{
            fontSize: '1.125rem',
            fontWeight: 700,
            margin: '0 0 0.25rem',
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-heading)'
          }}
        >
          {title}
        </h4>
        {description && (
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', margin: 0 }}>
            {description}
          </p>
        )}
      </div>

      {/* Grid Inputs Body */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1.25rem'
        }}
      >
        {children}
      </div>
    </div>
  );
}
