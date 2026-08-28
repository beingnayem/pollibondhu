import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { ShieldAlert } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: string[];
  requiredPermission?: string;
}

export function ProtectedRoute({
  children,
  allowedRoles,
  requiredPermission,
}: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, user, hasPermission } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '80vh',
          gap: '1rem',
        }}
      >
        <div
          style={{
            width: '40px',
            height: '40px',
            border: '3px solid var(--primary-light)',
            borderTopColor: 'var(--primary)',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
          }}
        />
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9375rem' }}>
          Verifying security authorization...
        </p>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  if (!isAuthenticated) {
    // Redirect to login but save the current location they were trying to go to
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Check roles constraint
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <UnauthorizedPage reason="You do not have the required role to access this console." />;
  }

  // Check permissions constraint
  if (requiredPermission && !hasPermission(requiredPermission)) {
    return (
      <UnauthorizedPage
        reason={`You lack the required functional permission: "${requiredPermission}"`}
      />
    );
  }

  return <>{children}</>;
}

function UnauthorizedPage({ reason }: { reason: string }) {
  return (
    <div className="container" style={{ paddingBlock: '5rem' }}>
      <div
        className="card"
        style={{
          maxWidth: '500px',
          marginInline: 'auto',
          textAlign: 'center',
          padding: '3rem 2rem',
          borderTop: '4px solid var(--danger)',
        }}
      >
        <ShieldAlert
          size={56}
          style={{ color: 'var(--danger)', marginBottom: '1.5rem' }}
        />
        <h2 style={{ fontSize: '1.75rem', marginBottom: '1rem', fontWeight: 800 }}>
          Access Forbidden (403)
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '0.9375rem' }}>
          {reason}
        </p>
        <div
          style={{
            fontSize: '0.8125rem',
            color: 'var(--text-tertiary)',
            backgroundColor: 'var(--card-bg)',
            padding: '0.75rem',
            borderRadius: 'var(--radius-sm)',
            border: '1px dashed var(--surface-border)',
            marginBottom: '2rem',
          }}
        >
          <strong>Security Note:</strong> Client authorization checks are for user experience. Real-time API calls are verified server-side.
        </div>
        <a href="/" className="btn btn-primary" style={{ width: '100%' }}>
          Return to Landing Portal
        </a>
      </div>
    </div>
  );
}
