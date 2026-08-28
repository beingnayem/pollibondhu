import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Save,
  CheckCircle2,
  AlertCircle,
  Wallet,
  Settings2,
  RefreshCw,
  Eye,
  EyeOff,
  Smartphone,
  Info,
  Camera
} from 'lucide-react';
import { apiClient } from '../../api/client';

interface UnionSettings {
  id: string;
  name_en: string;
  name_bn: string;
  upazila: string;
  district: string;
  bkash_number: string | null;
  nagad_number: string | null;
  payment_instructions: string | null;
  payment_screenshot_required: boolean;
}

interface SettingsFormState {
  bkash_number: string;
  nagad_number: string;
  payment_instructions: string;
  payment_screenshot_required: boolean;
}

export function PaymentSettings() {
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery<UnionSettings>({
    queryKey: ['union-settings'],
    queryFn: () => apiClient.get<UnionSettings>('/unions/settings'),
  });

  const [form, setForm] = useState<SettingsFormState>({
    bkash_number: '',
    nagad_number: '',
    payment_instructions: '',
    payment_screenshot_required: false,
  });
  const [showBkash, setShowBkash] = useState(false);
  const [showNagad, setShowNagad] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Sync fetched settings into local form state
  useEffect(() => {
    if (settings) {
      setForm({
        bkash_number: settings.bkash_number ?? '',
        nagad_number: settings.nagad_number ?? '',
        payment_instructions: settings.payment_instructions ?? '',
        payment_screenshot_required: settings.payment_screenshot_required,
      });
    }
  }, [settings?.id]);

  const mutation = useMutation({
    mutationFn: (payload: Partial<SettingsFormState>) =>
      apiClient.patch<UnionSettings>('/unions/settings', payload),
    onSuccess: (data) => {
      queryClient.setQueryData(['union-settings'], data);
      setSaveSuccess(true);
      setSaveError(null);
      setTimeout(() => setSaveSuccess(false), 3000);
    },
    onError: (err: Error) => {
      setSaveError(err.message || 'Failed to save settings.');
      setSaveSuccess(false);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    mutation.mutate({
      bkash_number: form.bkash_number || null,
      nagad_number: form.nagad_number || null,
      payment_instructions: form.payment_instructions || null,
      payment_screenshot_required: form.payment_screenshot_required,
    } as unknown as Partial<SettingsFormState>);
  };

  if (isLoading) {
    return (
      <div className="payment-settings-loading">
        <RefreshCw className="spinner-icon" size={24} />
        <span>Loading payment settings…</span>
      </div>
    );
  }

  const hasAnyAccount = !!(form.bkash_number || form.nagad_number);

  return (
    <div className="payment-settings-root">
      {/* Header */}
      <div className="ps-header">
        <div className="ps-header-icon">
          <Settings2 size={22} />
        </div>
        <div>
          <h1 className="ps-title">Payment Settings</h1>
          <p className="ps-subtitle">
            {settings?.name_en} &mdash; Configure bKash/Nagad accounts for citizens
          </p>
        </div>
      </div>

      {/* Status Banner */}
      {!hasAnyAccount && (
        <div className="ps-banner ps-banner--warning">
          <AlertCircle size={16} />
          <span>No MFS accounts configured yet. Citizens cannot pay until at least one account is added.</span>
        </div>
      )}
      {saveSuccess && (
        <div className="ps-banner ps-banner--success">
          <CheckCircle2 size={16} />
          <span>Payment settings saved successfully!</span>
        </div>
      )}
      {saveError && (
        <div className="ps-banner ps-banner--error">
          <AlertCircle size={16} />
          <span>{saveError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="ps-form">
        <div className="ps-grid">
          {/* ── bKash ── */}
          <div className="ps-card">
            <div className="ps-card-header ps-card-header--bkash">
              <div className="ps-card-icon ps-card-icon--bkash">
                <Wallet size={18} />
              </div>
              <div>
                <h2 className="ps-card-title">bKash Account</h2>
                <p className="ps-card-desc">Citizens will send payment to this number</p>
              </div>
            </div>

            <div className="ps-field-group">
              <label htmlFor="bkash_number" className="ps-label">
                <Smartphone size={13} /> Account Number
              </label>
              <div className="ps-input-wrapper">
                <span className="ps-input-prefix bkash">01</span>
                <input
                  id="bkash_number"
                  type={showBkash ? 'text' : 'password'}
                  placeholder="XXXXXXXXX"
                  maxLength={13}
                  value={form.bkash_number.startsWith('01') ? form.bkash_number.slice(2) : form.bkash_number}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, '');
                    setForm((f) => ({ ...f, bkash_number: raw ? `01${raw}` : '' }));
                  }}
                  className="ps-input ps-input--has-prefix"
                  autoComplete="off"
                />
                <button
                  type="button"
                  className="ps-reveal-btn"
                  onClick={() => setShowBkash((v) => !v)}
                  title={showBkash ? 'Hide' : 'Show'}
                >
                  {showBkash ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {form.bkash_number && (
                <p className="ps-hint ps-hint--green">
                  <CheckCircle2 size={11} /> Configured: {form.bkash_number}
                </p>
              )}
            </div>
          </div>

          {/* ── Nagad ── */}
          <div className="ps-card">
            <div className="ps-card-header ps-card-header--nagad">
              <div className="ps-card-icon ps-card-icon--nagad">
                <Wallet size={18} />
              </div>
              <div>
                <h2 className="ps-card-title">Nagad Account</h2>
                <p className="ps-card-desc">Citizens will send payment to this number</p>
              </div>
            </div>

            <div className="ps-field-group">
              <label htmlFor="nagad_number" className="ps-label">
                <Smartphone size={13} /> Account Number
              </label>
              <div className="ps-input-wrapper">
                <span className="ps-input-prefix nagad">01</span>
                <input
                  id="nagad_number"
                  type={showNagad ? 'text' : 'password'}
                  placeholder="XXXXXXXXX"
                  maxLength={13}
                  value={form.nagad_number.startsWith('01') ? form.nagad_number.slice(2) : form.nagad_number}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, '');
                    setForm((f) => ({ ...f, nagad_number: raw ? `01${raw}` : '' }));
                  }}
                  className="ps-input ps-input--has-prefix"
                  autoComplete="off"
                />
                <button
                  type="button"
                  className="ps-reveal-btn"
                  onClick={() => setShowNagad((v) => !v)}
                  title={showNagad ? 'Hide' : 'Show'}
                >
                  {showNagad ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {form.nagad_number && (
                <p className="ps-hint ps-hint--green">
                  <CheckCircle2 size={11} /> Configured: {form.nagad_number}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* ── Instructions ── */}
        <div className="ps-card ps-card--full">
          <div className="ps-card-header">
            <div className="ps-card-icon">
              <Info size={18} />
            </div>
            <div>
              <h2 className="ps-card-title">Payment Instructions</h2>
              <p className="ps-card-desc">
                These instructions are shown to citizens before they submit a transaction ID
              </p>
            </div>
          </div>

          <div className="ps-field-group">
            <label htmlFor="payment_instructions" className="ps-label">
              Instructions (Bangla or English)
            </label>
            <textarea
              id="payment_instructions"
              rows={5}
              maxLength={500}
              placeholder="e.g. Send money to the bKash/Nagad number listed above. After completing the payment, enter the transaction ID below. Include the reference: [Tracking ID]."
              value={form.payment_instructions}
              onChange={(e) => setForm((f) => ({ ...f, payment_instructions: e.target.value }))}
              className="ps-textarea"
            />
            <p className="ps-char-count">
              {form.payment_instructions.length}/500 characters
            </p>
          </div>

          {/* ── Screenshot Toggle ── */}
          <div className="ps-screenshot-row">
            <div className="ps-screenshot-info">
              <Camera size={18} className="ps-screenshot-icon" />
              <div>
                <p className="ps-screenshot-label">Require Payment Screenshot</p>
                <p className="ps-screenshot-desc">
                  When enabled, citizens must upload a screenshot of their payment confirmation before submitting the transaction ID
                </p>
              </div>
            </div>
            <button
              type="button"
              id="payment_screenshot_required"
              role="switch"
              aria-checked={form.payment_screenshot_required}
              className={`ps-toggle ${form.payment_screenshot_required ? 'ps-toggle--on' : ''}`}
              onClick={() =>
                setForm((f) => ({ ...f, payment_screenshot_required: !f.payment_screenshot_required }))
              }
            >
              <span className="ps-toggle-knob" />
            </button>
          </div>
          <p className={`ps-screenshot-status ${form.payment_screenshot_required ? 'on' : 'off'}`}>
            {form.payment_screenshot_required ? (
              <><CheckCircle2 size={13} /> Screenshot upload is required</>
            ) : (
              <><Info size={13} /> Screenshot upload is optional</>
            )}
          </p>
        </div>

        {/* ── Live Preview ── */}
        <div className="ps-card ps-card--full ps-preview-card">
          <p className="ps-preview-title">
            <Eye size={14} /> Citizen Preview
          </p>
          <p className="ps-preview-subtitle">This is what citizens will see on the payment screen:</p>

          <div className="ps-preview-box">
            {!hasAnyAccount ? (
              <p className="ps-preview-empty">No accounts configured yet.</p>
            ) : (
              <div className="ps-preview-accounts">
                {form.bkash_number && (
                  <div className="ps-preview-method ps-preview-method--bkash">
                    <span className="ps-preview-method-label">bKash</span>
                    <span className="ps-preview-method-number">{form.bkash_number}</span>
                  </div>
                )}
                {form.nagad_number && (
                  <div className="ps-preview-method ps-preview-method--nagad">
                    <span className="ps-preview-method-label">Nagad</span>
                    <span className="ps-preview-method-number">{form.nagad_number}</span>
                  </div>
                )}
              </div>
            )}
            {form.payment_instructions && (
              <p className="ps-preview-instructions">{form.payment_instructions}</p>
            )}
            <div className={`ps-preview-screenshot-badge ${form.payment_screenshot_required ? 'required' : 'optional'}`}>
              <Camera size={12} />
              {form.payment_screenshot_required ? 'Screenshot required' : 'Screenshot optional'}
            </div>
          </div>
        </div>

        {/* ── Save Button ── */}
        <div className="ps-footer">
          <button
            type="submit"
            id="save-payment-settings-btn"
            className="ps-save-btn"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <><RefreshCw size={16} className="spinner-icon" /> Saving…</>
            ) : (
              <><Save size={16} /> Save Payment Settings</>
            )}
          </button>
        </div>
      </form>

      <style>{`
        .payment-settings-loading {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 48px 24px;
          color: var(--clr-text-muted, #8b9ab0);
          font-size: 15px;
        }
        .ps-header {
          display: flex;
          align-items: center;
          gap: 16px;
          margin-bottom: 24px;
        }
        .ps-header-icon {
          width: 46px;
          height: 46px;
          border-radius: 12px;
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #fff;
          flex-shrink: 0;
        }
        .ps-title {
          font-size: 22px;
          font-weight: 700;
          color: var(--clr-text, #e2e8f0);
          margin: 0 0 2px;
        }
        .ps-subtitle {
          font-size: 13px;
          color: var(--clr-text-muted, #8b9ab0);
          margin: 0;
        }
        .ps-banner {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 16px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 500;
          margin-bottom: 20px;
        }
        .ps-banner--warning {
          background: rgba(234,179,8,0.12);
          border: 1px solid rgba(234,179,8,0.3);
          color: #fbbf24;
        }
        .ps-banner--success {
          background: rgba(16,185,129,0.12);
          border: 1px solid rgba(16,185,129,0.3);
          color: #34d399;
        }
        .ps-banner--error {
          background: rgba(239,68,68,0.12);
          border: 1px solid rgba(239,68,68,0.3);
          color: #f87171;
        }
        .ps-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .ps-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
          gap: 20px;
        }
        .ps-card {
          background: var(--clr-surface, rgba(255,255,255,0.04));
          border: 1px solid var(--clr-border, rgba(255,255,255,0.08));
          border-radius: 14px;
          padding: 22px 24px;
        }
        .ps-card--full { width: 100%; }
        .ps-card-header {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 20px;
          padding-bottom: 16px;
          border-bottom: 1px solid var(--clr-border, rgba(255,255,255,0.06));
        }
        .ps-card-icon {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          background: rgba(16,185,129,0.15);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #10b981;
          flex-shrink: 0;
        }
        .ps-card-icon--bkash {
          background: rgba(231,0,118,0.15);
          color: #e70076;
        }
        .ps-card-icon--nagad {
          background: rgba(255,138,0,0.15);
          color: #ff8a00;
        }
        .ps-card-header--bkash .ps-card-title { color: #e70076; }
        .ps-card-header--nagad .ps-card-title { color: #ff8a00; }
        .ps-card-title {
          font-size: 15px;
          font-weight: 700;
          color: var(--clr-text, #e2e8f0);
          margin: 0 0 2px;
        }
        .ps-card-desc {
          font-size: 12px;
          color: var(--clr-text-muted, #8b9ab0);
          margin: 0;
        }
        .ps-field-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .ps-label {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          font-weight: 600;
          color: var(--clr-text-muted, #8b9ab0);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .ps-input-wrapper {
          display: flex;
          align-items: center;
          background: var(--clr-input-bg, rgba(0,0,0,0.2));
          border: 1px solid var(--clr-border, rgba(255,255,255,0.1));
          border-radius: 10px;
          overflow: hidden;
          transition: border-color 0.2s;
        }
        .ps-input-wrapper:focus-within {
          border-color: #10b981;
          box-shadow: 0 0 0 3px rgba(16,185,129,0.12);
        }
        .ps-input-prefix {
          padding: 0 12px;
          font-size: 14px;
          font-weight: 700;
          color: #fff;
          background: rgba(16,185,129,0.2);
          height: 100%;
          display: flex;
          align-items: center;
          border-right: 1px solid rgba(255,255,255,0.08);
          min-height: 42px;
        }
        .ps-input-prefix.bkash { background: rgba(231,0,118,0.2); }
        .ps-input-prefix.nagad { background: rgba(255,138,0,0.2); }
        .ps-input {
          flex: 1;
          background: transparent;
          border: none;
          outline: none;
          padding: 10px 14px;
          font-size: 15px;
          font-weight: 600;
          color: var(--clr-text, #e2e8f0);
          letter-spacing: 0.08em;
          font-family: 'JetBrains Mono', 'Fira Code', monospace;
        }
        .ps-input::placeholder { color: var(--clr-text-muted, #4b5563); font-weight: 400; letter-spacing: 0; }
        .ps-reveal-btn {
          padding: 0 12px;
          background: transparent;
          border: none;
          color: var(--clr-text-muted, #6b7280);
          cursor: pointer;
          min-height: 42px;
          display: flex;
          align-items: center;
          transition: color 0.2s;
        }
        .ps-reveal-btn:hover { color: #10b981; }
        .ps-hint {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 12px;
        }
        .ps-hint--green { color: #34d399; }
        .ps-textarea {
          background: var(--clr-input-bg, rgba(0,0,0,0.2));
          border: 1px solid var(--clr-border, rgba(255,255,255,0.1));
          border-radius: 10px;
          padding: 12px 14px;
          font-size: 14px;
          color: var(--clr-text, #e2e8f0);
          resize: vertical;
          transition: border-color 0.2s;
          outline: none;
          line-height: 1.6;
          width: 100%;
          box-sizing: border-box;
        }
        .ps-textarea:focus {
          border-color: #10b981;
          box-shadow: 0 0 0 3px rgba(16,185,129,0.12);
        }
        .ps-textarea::placeholder { color: var(--clr-text-muted, #4b5563); }
        .ps-char-count {
          font-size: 11px;
          color: var(--clr-text-muted, #6b7280);
          text-align: right;
          margin: 0;
        }
        .ps-screenshot-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 16px 0 0;
          margin-top: 16px;
          border-top: 1px solid var(--clr-border, rgba(255,255,255,0.06));
        }
        .ps-screenshot-info {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          flex: 1;
        }
        .ps-screenshot-icon { color: #8b9ab0; margin-top: 2px; flex-shrink: 0; }
        .ps-screenshot-label {
          font-size: 14px;
          font-weight: 600;
          color: var(--clr-text, #e2e8f0);
          margin: 0 0 4px;
        }
        .ps-screenshot-desc {
          font-size: 12px;
          color: var(--clr-text-muted, #8b9ab0);
          margin: 0;
          line-height: 1.5;
        }
        .ps-toggle {
          position: relative;
          width: 48px;
          height: 26px;
          border-radius: 999px;
          background: rgba(148,163,184,0.22);
          border: none;
          cursor: pointer;
          transition: background 0.25s ease, box-shadow 0.25s ease;
          flex-shrink: 0;
        }
        .ps-toggle--on {
          background: linear-gradient(135deg, #0f766e, #14b8a6);
          box-shadow: 0 0 0 3px rgba(20,184,166,0.12);
        }
        .ps-toggle-knob {
          position: absolute;
          top: 3px;
          left: 3px;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #fff;
          transition: transform 0.25s;
          box-shadow: 0 1px 4px rgba(0,0,0,0.3);
        }
        .ps-toggle--on .ps-toggle-knob { transform: translateX(22px); }
        .ps-screenshot-status {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          font-weight: 500;
          margin: 10px 0 0;
        }
        .ps-screenshot-status.on { color: #34d399; }
        .ps-screenshot-status.off { color: #8b9ab0; }
        .ps-preview-card {
          background: var(--clr-surface, #ffffff);
          border-color: var(--clr-border, #dce7e1);
          box-shadow: var(--shadow-sm);
        }
        .ps-preview-title {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 15px;
          font-weight: 700;
          color: var(--text-primary);
          margin: 0 0 4px;
        }
        .ps-preview-subtitle {
          font-size: 12px;
          color: var(--text-secondary);
          margin: 0 0 16px;
          line-height: 1.5;
        }
        .ps-preview-box {
          background: var(--surface-light);
          border-radius: 10px;
          padding: 18px;
          border: 1px solid var(--surface-border);
        }
        .ps-preview-empty {
          color: var(--text-secondary);
          font-size: 13px;
          margin: 0;
          opacity: 0.9;
        }
        .ps-preview-accounts {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-bottom: 12px;
          align-items: stretch;
        }
        .ps-preview-method {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 14px;
          border-radius: 10px;
          font-size: 14px;
          min-height: 44px;
          transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease, background 0.2s ease;
          box-shadow: 0 4px 12px rgba(18,55,42,0.04);
          background: var(--surface);
          border: 1px solid var(--surface-border);
        }
        .ps-preview-method--bkash {
          border-left: 4px solid #E2136E;
        }
        .ps-preview-method--nagad {
          border-left: 4px solid #F7941D;
        }
        .ps-preview-method:hover {
          transform: translateY(-1px);
          background: var(--surface-light);
          box-shadow: 0 6px 16px rgba(18,55,42,0.06);
        }
        .ps-preview-method-label {
          font-weight: 700;
          font-size: 12px;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--text-primary);
        }
        .ps-preview-method--bkash .ps-preview-method-label { color: #B10D56; }
        .ps-preview-method--nagad .ps-preview-method-label { color: #C66A00; }
        .ps-preview-method-number {
          font-family: 'JetBrains Mono', 'Fira Code', monospace;
          font-weight: 700;
          color: var(--text-primary);
          letter-spacing: 0.02em;
          font-size: 14px;
          line-height: 1.2;
        }
        .ps-preview-instructions {
          font-size: 13px;
          color: var(--text-secondary);
          line-height: 1.6;
          margin: 0 0 12px;
          white-space: pre-wrap;
          background: var(--surface-light);
          border: 1px solid var(--surface-border);
          border-radius: 10px;
          padding: 12px 14px;
        }
        .ps-preview-screenshot-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 600;
        }
        .ps-preview-screenshot-badge.required {
          background: #FFF7EA;
          border: 1px solid rgba(247,148,29,0.28);
          color: #C66A00;
        }
        .ps-preview-screenshot-badge.optional {
          background: #E8EFEB;
          border: 1px solid var(--surface-border);
          color: var(--text-secondary);
        }
        .ps-footer {
          display: flex;
          justify-content: flex-end;
          padding-top: 4px;
        }
        .ps-save-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 28px;
          border-radius: 10px;
          background: linear-gradient(135deg, #0f766e, #14b8a6);
          color: #f8fafc;
          font-size: 14px;
          font-weight: 700;
          border: none;
          cursor: pointer;
          transition: transform 0.2s ease, box-shadow 0.2s ease, filter 0.2s ease;
          box-shadow: 0 10px 22px rgba(15,118,110,0.22);
        }
        .ps-save-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          filter: brightness(1.03);
          box-shadow: 0 12px 26px rgba(15,118,110,0.28);
        }
        .ps-save-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .spinner-icon { animation: spin 1s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
