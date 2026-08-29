import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { getDashboardPath, useAuth } from './AuthContext';
import { apiClient } from '../../api/client';
import { Phone, Lock, AlertCircle, ArrowLeft } from 'lucide-react';
import { useLanguage } from '../common';

export function Login() {
  const { login, isAuthenticated, user } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // If already authenticated, redirect
  React.useEffect(() => {
    if (isAuthenticated) {
      navigate(getDashboardPath(user?.role), { replace: true });
    }
  }, [isAuthenticated, navigate, user?.role]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      const response = await apiClient.post<{ access_token: string; refresh_token: string }>('/auth/login', {
        phone,
        password,
      }, { headers: { 'X-Handle-Error-Locally': 'true' } });
      const authenticatedUser = await login(response.access_token, response.refresh_token);
      if (!authenticatedUser) {
        throw new Error('Unable to load your account profile. Please try again.');
      }
      navigate(getDashboardPath(authenticatedUser?.role), { replace: true });
    } catch (err: any) {
      setErrorMsg(err.message || 'Incorrect phone number or password. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '90vh',
        padding: '2rem 1rem',
      }}
    >
      <div
        className="card auth-card"
        style={{
          width: '100%',
          maxWidth: '440px',
          padding: '2.5rem 2rem',
          boxShadow: 'var(--shadow-lg)',
          backdropFilter: 'blur(16px)',
          backgroundColor: 'rgba(255, 255, 255, 0.75)',
        }}
      >
        <button type="button" className="btn btn-ghost auth-language-switcher" onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}>
          {language === 'en' ? 'বাংলা' : 'EN'}
        </button>
        {/* Back Link */}
        <Link
          to="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.875rem',
            color: 'var(--text-secondary)',
            textDecoration: 'none',
            marginBottom: '1.5rem',
            transition: 'color 0.2s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--primary)')}
          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
        >
          <ArrowLeft size={16} />
          {t('auth.backToPortal')}
        </Link>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
            <img
              src="/furfuri_nagar.png"
              alt="Furfuri Nagar Union Parishad"
              style={{
                width: '92px',
                height: '92px',
                objectFit: 'contain',
                borderRadius: '24px',
                padding: '10px',
                background: 'linear-gradient(180deg, rgba(255,255,255,.95), rgba(236,253,245,.92))',
                border: '1px solid rgba(21, 128, 61, 0.12)',
                boxShadow: '0 16px 34px rgba(15, 23, 42, 0.08)',
              }}
            />
          </div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: '0 0 0.5rem' }}>
            {t('auth.login')}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: 0 }}>
            {t('auth.loginDescription')}
          </p>
          <p className="union-slogan union-slogan--auth">“Dimag ki batti jalegi, Furfuri Nagar ab digitally chalegi!”</p>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.75rem',
              backgroundColor: 'var(--danger-light)',
              color: 'var(--danger)',
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1.5rem',
              fontSize: '0.875rem',
              border: '1px solid rgba(220, 38, 38, 0.1)',
            }}
          >
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '0.125rem' }} />
            <div>{errorMsg}</div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Phone Input */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
            <label htmlFor="login_phone" style={{ fontSize: '0.875rem', fontWeight: 500 }}>
              {t('auth.phone')}
            </label>
            <div style={{ position: 'relative' }}>
              <Phone
                size={18}
                style={{
                  position: 'absolute',
                  left: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-tertiary)',
                }}
              />
              <input
                id="login_phone"
                type="tel"
                placeholder={t('auth.phonePlaceholder')}
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem 0.75rem 2.5rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--surface-border)',
                  outline: 'none',
                  fontSize: '0.9375rem',
                }}
              />
            </div>
          </div>

          {/* Password Input */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
            <label htmlFor="login_password" style={{ fontSize: '0.875rem', fontWeight: 500 }}>
              {t('auth.password')}
            </label>
            <div style={{ position: 'relative' }}>
              <Lock
                size={18}
                style={{
                  position: 'absolute',
                  left: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-tertiary)',
                }}
              />
              <input
                id="login_password"
                type="password"
                placeholder={t('auth.passwordPlaceholder')}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem 0.75rem 2.5rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--surface-border)',
                  outline: 'none',
                  fontSize: '0.9375rem',
                }}
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isSubmitting}
            style={{
              paddingBlock: '0.875rem',
              fontWeight: 600,
              marginTop: '0.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
            }}
          >
            {isSubmitting ? t('auth.signingIn') : t('auth.loginBtn')}
          </button>
        </form>
        <div style={{ marginTop: '1rem', textAlign: 'center' }}>
          <Link to="/forgot-password" style={{ fontSize: '0.875rem', fontWeight: 700 }}>Forgot password?</Link>
        </div>

        {/* Footer info */}
        <div style={{ textAlign: 'center', marginTop: '2rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
          {t('auth.registerPrompt')}{' '}
          <Link
            to="/register"
            style={{
              color: 'var(--primary)',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            {t('auth.registerHere')}
          </Link>
        </div>
      </div>
    </div>
  );
}
