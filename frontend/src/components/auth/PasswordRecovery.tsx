import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Lock, Phone } from 'lucide-react';
import { apiClient } from '../../api/client';

function RecoveryShell({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <div className="auth-page-shell">
      <section className="card auth-card auth-recovery-card">
        <Link to="/login" className="auth-back-link"><ArrowLeft size={16} /> Back to sign in</Link>
        <div className="auth-recovery-heading">
          <div className="auth-recovery-icon"><KeyRound size={26} /></div>
          <h1>{title}</h1>
          <p>{description}</p>
          <p className="union-slogan union-slogan--auth">“Dimag ki batti jalegi, Furfuri Nagar ab digitally chalegi!”</p>
        </div>
        {children}
      </section>
    </div>
  );
}

export function ForgotPassword() {
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setIsSubmitting(true);
    try {
      const response = await apiClient.post<{ message: string; reset_token?: string }>('/auth/password-reset/request', { phone }, { headers: { 'X-Handle-Error-Locally': 'true' } });
      setMessage(response.message);
      if (response.reset_token) {
        sessionStorage.setItem('furfuri_password_reset_token', response.reset_token);
      }
      navigate('/reset-password');
    } catch (requestError: any) {
      setError(requestError.message || 'Unable to start password recovery. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <RecoveryShell title="Forgot your password?" description="Enter the phone number connected to your Furfuri Nagar account to begin password recovery.">
      {error && <div className="auth-message auth-message--error"><AlertCircle size={18} /> {error}</div>}
      {message && <div className="auth-message auth-message--success"><CheckCircle2 size={18} /> {message}</div>}
      <form className="auth-recovery-form" onSubmit={submit}>
        <label htmlFor="recovery-phone">Registered phone number</label>
        <div className="auth-input-with-icon"><Phone size={18} /><input id="recovery-phone" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="017XXXXXXXX" required autoComplete="tel" /></div>
        <button className="btn btn-primary" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Requesting…' : 'Continue to reset password'}</button>
      </form>
    </RecoveryShell>
  );
}

export function ResetPassword() {
  const navigate = useNavigate();
  const [resetToken] = useState(() => sessionStorage.getItem('furfuri_password_reset_token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!resetToken) return setError('Your password recovery session has expired. Please start again from Forgot password.');
    if (newPassword.length < 8) return setError('Your new password must contain at least 8 characters.');
    if (newPassword !== confirmPassword) return setError('The passwords do not match.');
    setIsSubmitting(true);
    try {
      await apiClient.post('/auth/password-reset/confirm', { reset_token: resetToken, new_password: newPassword }, { headers: { 'X-Handle-Error-Locally': 'true' } });
      sessionStorage.removeItem('furfuri_password_reset_token');
      navigate('/login', { replace: true, state: { passwordReset: true } });
    } catch (requestError: any) {
      setError(requestError.message || 'Unable to reset the password. The reset token may have expired.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <RecoveryShell title="Set a new password" description="Choose a strong password for your account. Your reset token is valid for a limited time.">
      {error && <div className="auth-message auth-message--error"><AlertCircle size={18} /> {error}</div>}
      <form className="auth-recovery-form" onSubmit={submit}>
        <label htmlFor="new-password">New password</label>
        <div className="auth-input-with-icon"><Lock size={18} /><input id="new-password" type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={8} required autoComplete="new-password" /></div>
        <label htmlFor="confirm-password">Confirm new password</label>
        <div className="auth-input-with-icon"><Lock size={18} /><input id="confirm-password" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={8} required autoComplete="new-password" /></div>
        <button className="btn btn-primary" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Updating…' : 'Reset password'}</button>
      </form>
    </RecoveryShell>
  );
}
