import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { PageLayout } from '../layout/PageLayout';
import { PasswordChangeForm } from '../auth/PasswordChangeForm';

type Profile = {
  phone: string;
  role: string;
  profile?: { full_name_en: string; full_name_bn: string; nid?: string; brn?: string; date_of_birth?: string; ward_number?: number; village?: string };
};

export function AdminProfile() {
  const { data: user, isLoading, refetch } = useQuery<Profile>({ queryKey: ['my-profile'], queryFn: () => apiClient.get('/profile') });
  const [form, setForm] = useState({ full_name_en: '', full_name_bn: '', ward_number: '', village: '' });

  useEffect(() => {
    if (user?.profile) setForm({ full_name_en: user.profile.full_name_en, full_name_bn: user.profile.full_name_bn, ward_number: String(user.profile.ward_number || ''), village: user.profile.village || '' });
  }, [user]);

  const save = useMutation({
    mutationFn: () => apiClient.put('/profile', { ...form, ward_number: Number(form.ward_number) }),
    onSuccess: () => refetch(),
  });

  return <PageLayout title="My Profile">
    <div className="card" style={{ maxWidth: '680px', padding: '1.5rem' }}>
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
          marginBottom: '1.5rem',
          padding: '1.25rem 1rem',
          borderRadius: 'var(--radius-lg)',
          color: '#f7fff4',
          background: 'linear-gradient(180deg, #8bc34a 0%, #4f8f3c 30%, #2e6a43 100%)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,.18)',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'repeating-linear-gradient(115deg, rgba(255,255,255,.10) 0 18px, transparent 18px 44px)',
            opacity: 0.4,
          }}
        />
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '1rem', maxWidth: '56rem' }}>
          <img
            src="/furfuri_nagar.png"
            alt="Furfuri Nagar Union Parishad"
            style={{
              width: '54px',
              height: '54px',
              objectFit: 'contain',
              borderRadius: '16px',
              padding: '6px',
              background: 'rgba(255,255,255,.92)',
              border: '1px solid rgba(255,255,255,.35)',
              boxShadow: '0 14px 28px rgba(15, 23, 42, 0.14)',
            }}
          />
          <div style={{ textShadow: '0 1px 8px rgba(0,0,0,.24)', background: 'rgba(8, 35, 20, 0.18)', padding: '0.65rem 0.85rem', borderRadius: '16px' }}>
            <strong style={{ display: 'block', marginBottom: '0.15rem' }}>Furfuri Nagar Union Parishad</strong><small style={{ display: 'block', color: 'rgba(245, 255, 245, 0.94)', fontSize: '0.92rem', lineHeight: 1.45 }}>Administrative account</small>
          </div>
        </div>
      </div>
      {isLoading ? <p>Loading profile…</p> : <form onSubmit={(event) => { event.preventDefault(); save.mutate(); }} style={{ display: 'grid', gap: '1rem' }}>
        <div className="profile-meta-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', color: 'var(--text-secondary)' }}><span>Phone: {user?.phone}</span><span>Role: {user?.role}</span><span>NID / BRN: {user?.profile?.nid || user?.profile?.brn || 'Not provided'}</span><span>Date of birth: {user?.profile?.date_of_birth || 'Not provided'}</span></div>
        {[['full_name_en', 'English name', 'text'], ['full_name_bn', 'Bangla name', 'text'], ['ward_number', 'Ward number', 'number'], ['village', 'Village', 'text']].map(([field, label, type]) => <label key={field} style={{ display: 'grid', gap: '0.35rem' }}>{label}<input required type={type} value={form[field as keyof typeof form]} onChange={(event) => setForm({ ...form, [field]: event.target.value })} style={{ padding: '0.65rem', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-sm)' }} /></label>)}
        {save.isError && <p style={{ color: 'var(--danger)', margin: 0 }}>Could not save your profile.</p>}
        <button type="submit" className="btn btn-primary" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save profile'}</button>
      </form>}
      <PasswordChangeForm />
    </div>
  </PageLayout>;
}
