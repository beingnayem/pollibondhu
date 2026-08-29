import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { apiClient } from '../../api/client';
import { PasswordChangeForm } from '../auth/PasswordChangeForm';

type User = { phone: string; role: string; profile?: { full_name_en: string; full_name_bn: string; nid?: string; brn?: string; date_of_birth?: string; ward_number?: number; village?: string } };

export function CitizenProfile() {
  const { data: user, isLoading, refetch } = useQuery<User>({ queryKey: ['citizen-profile'], queryFn: () => apiClient.get('/profile') });
  const [form, setForm] = useState({ full_name_en: '', full_name_bn: '', ward_number: '', village: '' });
  useEffect(() => { if (user?.profile) setForm({ full_name_en: user.profile.full_name_en, full_name_bn: user.profile.full_name_bn, ward_number: String(user.profile.ward_number || ''), village: user.profile.village || '' }); }, [user]);
  const save = useMutation({ mutationFn: () => apiClient.put('/profile', { ...form, ward_number: Number(form.ward_number) }), onSuccess: () => refetch() });
  return <div className="container" style={{ maxWidth: '860px', paddingBlock: '2.5rem' }}>
    <div className="card" style={{ overflow: 'hidden', border: '1px solid var(--surface-border)' }}>
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          padding: '2rem',
          color: '#f8fff7',
          background: 'linear-gradient(180deg, #8bc34a 0%, #4f8f3c 28%, #2f6b43 100%)',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'repeating-linear-gradient(115deg, rgba(255,255,255,.10) 0 18px, transparent 18px 44px)',
            opacity: 0.45,
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 'auto -12% -34% -12%',
            height: '62%',
            borderRadius: '50% 50% 0 0',
            background: 'radial-gradient(circle at 50% 0, rgba(255,255,255,.22), transparent 64%)',
          }}
        />
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '1rem', maxWidth: '56rem' }}>
          <img
            src="/furfuri_nagar.png"
            alt="Furfuri Nagar Union Parishad"
            style={{
              width: '64px',
              height: '64px',
              objectFit: 'contain',
              borderRadius: '18px',
              padding: '8px',
              background: 'rgba(255,255,255,.92)',
              border: '1px solid rgba(255,255,255,.35)',
              boxShadow: '0 14px 34px rgba(15, 23, 42, 0.14)',
            }}
          />
          <div style={{ textShadow: '0 1px 8px rgba(0,0,0,.24)', background: 'rgba(8, 35, 20, 0.18)', padding: '0.7rem 0.9rem', borderRadius: '16px' }}>
            <h1 style={{ margin: '0 0 0.25rem' }}>My Citizen Profile</h1>
            <p style={{ margin: 0, opacity: 1, color: 'rgba(245, 255, 245, 0.96)', fontSize: '0.98rem', lineHeight: 1.45 }}>Keep your service application details accurate.</p>
          </div>
        </div>
      </div>
      {isLoading ? <p style={{ padding: '2rem' }}>Loading profile…</p> : <form onSubmit={(event) => { event.preventDefault(); save.mutate(); }} style={{ padding: '2rem', display: 'grid', gap: '1rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.75rem', padding: '1rem', background: 'var(--background)', borderRadius: 'var(--radius-md)', fontSize: '0.875rem' }}><span><b>Phone</b><br />{user?.phone}</span><span><b>NID / BRN</b><br />{user?.profile?.nid || user?.profile?.brn || 'Not provided'}</span><span><b>Date of birth</b><br />{user?.profile?.date_of_birth || 'Not provided'}</span></div>
        {[['full_name_en', 'Full name (English)', 'text'], ['full_name_bn', 'পূর্ণ নাম (বাংলা)', 'text'], ['ward_number', 'Ward number', 'number'], ['village', 'Village', 'text']].map(([field, label, type]) => <label key={field} style={{ display: 'grid', gap: '.35rem', fontWeight: 600 }}>{label}<input required type={type} value={form[field as keyof typeof form]} onChange={(event) => setForm({ ...form, [field]: event.target.value })} style={{ padding: '.75rem', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-sm)' }} /></label>)}
        {save.isSuccess && <p style={{ margin: 0, color: 'var(--primary)', display: 'flex', gap: '.4rem' }}><ShieldCheck size={18} /> Profile updated successfully.</p>}
        <button className="btn btn-primary" type="submit" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save profile changes'}</button>
      </form>}
      <div style={{ padding: '0 2rem 2rem' }}><PasswordChangeForm /></div>
    </div>
  </div>;
}
