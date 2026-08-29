import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { CheckCircle2, KeyRound, Lock } from 'lucide-react';
import { apiClient } from '../../api/client';

export function PasswordChangeForm() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const changePassword = useMutation({
    mutationFn: () => apiClient.post<{ message: string }>('/profile/change-password', {
      current_password: currentPassword,
      new_password: newPassword,
    }, { headers: { 'X-Handle-Error-Locally': 'true' } }),
    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setError('');
    },
    onError: (requestError: any) => setError(requestError.message || 'Unable to change your password.'),
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (newPassword.length < 8) return setError('Your new password must contain at least 8 characters.');
    if (newPassword !== confirmPassword) return setError('The new passwords do not match.');
    changePassword.mutate();
  };

  return (
    <section className="password-change-card">
      <div className="password-change-heading"><span><KeyRound size={20} /></span><div><h3>Password and security</h3><p>Use your current password to set a new password for this account.</p></div></div>
      {error && <p className="password-change-message password-change-message--error">{error}</p>}
      {changePassword.isSuccess && <p className="password-change-message password-change-message--success"><CheckCircle2 size={17} /> Password changed successfully.</p>}
      <form className="password-change-form" onSubmit={submit}>
        <label>Current password<div className="auth-input-with-icon"><Lock size={17} /><input type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoComplete="current-password" required /></div></label>
        <label>New password<div className="auth-input-with-icon"><Lock size={17} /><input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={8} autoComplete="new-password" required /></div></label>
        <label>Confirm new password<div className="auth-input-with-icon"><Lock size={17} /><input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={8} autoComplete="new-password" required /></div></label>
        <button className="btn btn-primary" type="submit" disabled={changePassword.isPending}>{changePassword.isPending ? 'Updating password…' : 'Change password'}</button>
      </form>
    </section>
  );
}
