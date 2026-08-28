import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  className?: string;
}

export function StatCard({
  title,
  value,
  icon,
  change,
  changeType = 'neutral',
  className = '',
}: StatCardProps) {
  const getTrendStyles = () => {
    switch (changeType) {
      case 'positive':
        return {
          color: 'var(--success)',
          bgColor: 'rgba(16, 185, 129, 0.08)',
          icon: <ArrowUpRight size={14} style={{ marginRight: '2px' }} />
        };
      case 'negative':
        return {
          color: 'var(--danger)',
          bgColor: 'rgba(239, 68, 68, 0.08)',
          icon: <ArrowDownRight size={14} style={{ marginRight: '2px' }} />
        };
      case 'neutral':
      default:
        return {
          color: 'var(--text-secondary)',
          bgColor: 'var(--background)',
          icon: <Minus size={14} style={{ marginRight: '2px' }} />
        };
    }
  };

  const trend = getTrendStyles();

  return (
    <div
      className={`card ${className}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        padding: '1.25rem',
        backgroundColor: 'var(--surface)',
        border: '1px solid var(--surface-border)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-sm)',
        transition: 'all var(--transition-normal)'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = 'var(--shadow-glow)';
        e.currentTarget.style.transform = 'translateY(-2px)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
        e.currentTarget.style.transform = 'translateY(0)';
      }}
    >
      <div className="stat-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' }}>
        <h4 style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {title}
        </h4>
        {icon && (
          <div className="stat-card-icon" style={{
            padding: '0.5rem',
            backgroundColor: 'var(--primary-light)',
            color: 'var(--primary)',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            {icon}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em', lineHeight: 1 }}>
          {value}
        </span>
        {change && (
          <div className="stat-card-trend" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', marginTop: '0.25rem' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '0.125rem 0.5rem',
                borderRadius: 'var(--radius-full)',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: trend.color,
                backgroundColor: trend.bgColor
              }}
            >
              {trend.icon}
              {change}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginLeft: '0.5rem' }}>
              since last month
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
