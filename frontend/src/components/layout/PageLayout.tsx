import React from 'react';
import { Link } from 'react-router-dom';

interface Breadcrumb {
  label: string;
  path: string;
}

interface PageLayoutProps {
  title: string;
  breadcrumbs?: Breadcrumb[];
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function PageLayout({ title, breadcrumbs, actions, children }: PageLayoutProps) {
  return (
    <div className="container page-shell">
      {/* Breadcrumbs */}
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav aria-label="breadcrumb" style={{ marginBottom: '1rem', fontSize: '0.875rem' }}>
          <ol style={{ display: 'flex', listStyle: 'none', padding: 0, margin: 0, gap: '0.5rem', alignItems: 'center' }}>
            <li>
              <Link to="/" style={{ color: 'var(--text-secondary)' }}>Home</Link>
            </li>
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={crumb.path}>
                <li style={{ color: 'var(--text-tertiary)' }}>/</li>
                <li>
                  {idx === breadcrumbs.length - 1 ? (
                    <span style={{ color: 'var(--text-primary)', fontWeight: 500 }} aria-current="page">
                      {crumb.label}
                    </span>
                  ) : (
                    <Link to={crumb.path} style={{ color: 'var(--text-secondary)' }}>
                      {crumb.label}
                    </Link>
                  )}
                </li>
              </React.Fragment>
            ))}
          </ol>
        </nav>
      )}

      {/* Page Header */}
      <div className="page-header">
        <h2>{title}</h2>
        {actions && <div style={{ display: 'flex', gap: '0.75rem' }}>{actions}</div>}
      </div>

      {/* Main Content Area */}
      <div className="fade-in">{children}</div>
    </div>
  );
}
