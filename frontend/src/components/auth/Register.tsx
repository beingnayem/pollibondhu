import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { useLanguage } from '../common';

export function Register() {
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const [fullNameEn, setFullNameEn] = useState('');
  const [fullNameBn, setFullNameBn] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [nid, setNid] = useState('');
  const [brn, setBrn] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [wardNumber, setWardNumber] = useState(1);
  const [village, setVillage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    // Bangladesh phone validation
    const bdPhoneRegex = /^(?:\+88|88)?(01[3-9]\d{8})$/;
    if (!bdPhoneRegex.test(phone)) {
      setErrorMsg('Invalid Bangladesh phone number format. Must match e.g. 01712345678.');
      return;
    }

    // Require either NID or BRN
    if (!nid && !brn) {
      setErrorMsg('You must provide either your National ID (NID) or Birth Registration Number (BRN) to register.');
      return;
    }

    // NID age validation: if NID is supplied, age must be at least 18 years
    if (nid && dateOfBirth) {
      const birthDate = new Date(dateOfBirth);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      if (age < 18) {
        setErrorMsg('Citizens registering with an NID must be at least 18 years old.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      await apiClient.post('/auth/register', {
        phone,
        password,
        full_name_en: fullNameEn,
        full_name_bn: fullNameBn,
        nid: nid || null,
        brn: brn || null,
        date_of_birth: dateOfBirth,
        ward_number: Number(wardNumber),
        village,
      });

      // Redirect to login after successful registration
      navigate('/login');
    } catch (err: any) {
      setErrorMsg(err.message || 'Registration failed. Please review your inputs.');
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
        minHeight: '100vh',
        padding: '3rem 1rem',
      }}
    >
      <div
        className="card auth-card"
        style={{
          width: '100%',
          maxWidth: '560px',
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
            {t('auth.registerTitle')}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: 0 }}>
            Create an account to access official Parishad digital certificates and services.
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
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            {/* Full Name English */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label htmlFor="reg_name_en" style={{ fontSize: '0.875rem', fontWeight: 500 }}>
                {t('auth.fullNameEn')}
              </label>
              <input
                id="reg_name_en"
                type="text"
                placeholder="e.g. Abul Kalam"
                required
                value={fullNameEn}
                onChange={(e) => setFullNameEn(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--surface-border)',
                  outline: 'none',
                  fontSize: '0.9375rem',
                }}
              />
            </div>

            {/* Full Name Bangla */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label htmlFor="reg_name_bn" style={{ fontSize: '0.875rem', fontWeight: 500 }}>
                {t('auth.fullNameBn')}
              </label>
              <input
                id="reg_name_bn"
                type="text"
                placeholder="উদা: আবুল কালাম"
                required
                value={fullNameBn}
                onChange={(e) => setFullNameBn(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--surface-border)',
                  outline: 'none',
                  fontSize: '0.9375rem',
                }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            {/* Phone Number */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label htmlFor="reg_phone" style={{ fontSize: '0.875rem', fontWeight: 500 }}>
                Phone Number
              </label>
              <input
                id="reg_phone"
                type="tel"
                placeholder="017xxxxxxxx"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--surface-border)',
                  outline: 'none',
                  fontSize: '0.9375rem',
                }}
              />
            </div>

            {/* Password */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label htmlFor="reg_password" style={{ fontSize: '0.875rem', fontWeight: 500 }}>
                Password
              </label>
              <input
                id="reg_password"
                type="password"
                placeholder="Min 6 characters"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--surface-border)',
                  outline: 'none',
                  fontSize: '0.9375rem',
                }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            {/* NID */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label htmlFor="reg_nid" style={{ fontSize: '0.875rem', fontWeight: 500 }}>
                National ID (NID)
              </label>
              <input
                id="reg_nid"
                type="text"
                placeholder="10 or 17 digit NID"
                value={nid}
                onChange={(e) => setNid(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--surface-border)',
                  outline: 'none',
                  fontSize: '0.9375rem',
                }}
              />
            </div>

            {/* BRN */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label htmlFor="reg_brn" style={{ fontSize: '0.875rem', fontWeight: 500 }}>
                Birth Reg. No (BRN)
              </label>
              <input
                id="reg_brn"
                type="text"
                placeholder="17 digit Birth Reg No."
                value={brn}
                onChange={(e) => setBrn(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--surface-border)',
                  outline: 'none',
                  fontSize: '0.9375rem',
                }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1rem' }}>
            {/* Date of Birth */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label htmlFor="reg_dob" style={{ fontSize: '0.875rem', fontWeight: 500 }}>
                Date of Birth
              </label>
              <input
                id="reg_dob"
                type="date"
                required
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--surface-border)',
                  outline: 'none',
                  fontSize: '0.9375rem',
                }}
              />
            </div>

            {/* Village */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label htmlFor="reg_village" style={{ fontSize: '0.875rem', fontWeight: 500 }}>
                Village Name / গ্রাম
              </label>
              <input
                id="reg_village"
                type="text"
                placeholder="e.g. Baniachong"
                required
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--surface-border)',
                  outline: 'none',
                  fontSize: '0.9375rem',
                }}
              />
            </div>
          </div>

          {/* Ward Number */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
            <label htmlFor="reg_ward" style={{ fontSize: '0.875rem', fontWeight: 500 }}>
              Ward Number (1-9)
            </label>
            <input
              id="reg_ward"
              type="number"
              min="1"
              max="9"
              required
              value={wardNumber}
              onChange={(e) => setWardNumber(Number(e.target.value))}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--surface-border)',
                outline: 'none',
                fontSize: '0.9375rem',
              }}
            />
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
            {isSubmitting ? 'Processing Registration...' : 'Register'}
          </button>
        </form>

        {/* Footer info */}
        <div style={{ textAlign: 'center', marginTop: '2rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
          Already registered?{' '}
          <Link
            to="/login"
            style={{
              color: 'var(--primary)',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            Sign in here
          </Link>
        </div>
      </div>
    </div>
  );
}
