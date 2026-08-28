import { useQuery } from '@tanstack/react-query';
import { useSearchParams, Link } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { AlertTriangle, ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';

interface CertificateVerifyResponse {
  certificate_number: string;
  service_title_en: string;
  service_title_bn: string;
  recipient_name_en: string;
  recipient_name_bn: string;
  issued_at: string;
  union_name_en: string;
  union_name_bn: string;
  is_active: boolean;
}

export function VerifyCertificate() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const { data, isLoading, error } = useQuery({
    queryKey: ['verify-certificate', token],
    queryFn: () => {
      if (!token) throw new Error('No token provided');
      return apiClient.get<CertificateVerifyResponse>(`/certificates/verify?token=${token}`);
    },
    enabled: !!token,
    retry: false
  });

  return (
    <div style={{ maxWidth: '600px', margin: '4rem auto', paddingInline: '1rem' }}>
      {/* Return Home Button */}
      <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', textDecoration: 'none', marginBottom: '2rem', fontSize: '0.875rem' }}>
        <ArrowLeft size={16} /> Back to Citizen Portal
      </Link>

      {!token ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem 2rem', border: '1px solid var(--surface-border)' }}>
          <AlertTriangle size={48} style={{ color: 'var(--danger)', margin: '0 auto 1.5rem' }} />
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.5rem' }}>Missing Token / টোকেন অনুপস্থিত</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
            Please scan the QR code printed on the official certificate or provide a valid verification token to verify its authenticity.
          </p>
        </div>
      ) : isLoading ? (
        <div style={{ textAlign: 'center', padding: '4rem 0' }}>
          <Loader2 size={36} className="animate-spin" style={{ color: 'var(--primary)', margin: '0 auto 1rem' }} />
          <p style={{ color: 'var(--text-secondary)' }}>Querying Union Parishad database...</p>
        </div>
      ) : error || !data ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem 2rem', border: '1px solid rgba(220, 38, 38, 0.1)', backgroundColor: 'rgba(220, 38, 38, 0.02)' }}>
          <AlertTriangle size={54} style={{ color: 'var(--danger)', margin: '0 auto 1.5rem' }} />
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--danger)', marginBottom: '0.5rem' }}>
            INVALID CERTIFICATE / অবৈধ সনদপত্র
          </h2>
          <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '1rem' }}>
            Warning: The provided verification token is invalid or inactive.
          </p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9375rem', margin: 0 }}>
            This certificate does not exist in the official PolliBondhu database or has been revoked. It may be counterfeited or tampered with.
          </p>
        </div>
      ) : (
        <div className="card" style={{ 
          padding: '2.5rem', 
          border: '1px solid rgba(5, 150, 105, 0.2)', 
          backgroundColor: 'rgba(5, 150, 105, 0.01)',
          boxShadow: '0 10px 25px -5px rgba(5, 150, 105, 0.05)'
        }}>
          {/* Approved Header Badge */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', marginBottom: '2rem' }}>
            <ShieldCheck size={64} style={{ color: 'var(--primary)', marginBottom: '1rem' }} />
            <h2 style={{ fontSize: '1.625rem', fontWeight: 800, color: 'var(--primary)', margin: '0 0 0.25rem' }}>
              VERIFIED OFFICIAL CERTIFICATE
            </h2>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--primary)', margin: '0 0 1rem' }}>
              সত্যতা যাচাইকৃত সনদপত্র
            </h3>
            <span className="badge badge-success" style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}>
              ✓ Authenticity Guaranteed / সক্রিয় ও বৈধ
            </span>
          </div>

          {/* Certificate Metadata Grid */}
          <div style={{ 
            borderTop: '1px solid var(--surface-border)', 
            borderBottom: '1px solid var(--surface-border)',
            paddingBlock: '1.5rem',
            marginBottom: '1.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.875rem', color: 'var(--text-tertiary)' }}>Certificate No / সনদপত্র নং:</span>
              <span style={{ fontWeight: 700, fontFamily: 'monospace', color: 'var(--text-primary)' }}>{data.certificate_number}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.875rem', color: 'var(--text-tertiary)' }}>Service Title / সেবার নাম:</span>
              <span style={{ fontWeight: 600, color: 'var(--text-primary)', textAlign: 'right' }}>
                {data.service_title_en} <br/>
                <small style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{data.service_title_bn}</small>
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.875rem', color: 'var(--text-tertiary)' }}>Issued To / প্রাপক নাগরিক:</span>
              <span style={{ fontWeight: 600, color: 'var(--text-primary)', textAlign: 'right' }}>
                {data.recipient_name_en} <br/>
                <small style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{data.recipient_name_bn}</small>
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.875rem', color: 'var(--text-tertiary)' }}>Issue Date / প্রদানের তারিখ:</span>
              <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                {new Date(data.issued_at).toLocaleDateString(undefined, { dateStyle: 'long' })}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.875rem', color: 'var(--text-tertiary)' }}>Issuing Union / প্রদানকারী ইউনিয়ন:</span>
              <span style={{ fontWeight: 600, color: 'var(--text-primary)', textAlign: 'right' }}>
                {data.union_name_en} <br/>
                <small style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{data.union_name_bn}</small>
              </span>
            </div>
          </div>

          {/* System Footer Note */}
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: 0, textAlign: 'center', lineHeight: '1.4' }}>
            This certificate is digitally signed and officially verified by the PolliBondhu Union Parishad records system. No physical signature is required to verify its validity.
          </p>
        </div>
      )}
    </div>
  );
}
