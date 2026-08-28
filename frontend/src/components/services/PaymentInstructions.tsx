import { useState, useRef } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  Copy,
  CheckCircle2,
  AlertTriangle,
  Camera,
  Hash,
  Info,
  ArrowRight,
  RefreshCw,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { apiClient } from '../../api/client';

/* ─── Types ─────────────────────────────────────────────── */

interface UnionSettings {
  bkash_number: string | null;
  nagad_number: string | null;
  payment_instructions: string | null;
  payment_screenshot_required: boolean;
}

interface PaymentSubmitPayload {
  application_id: string;
  method: string;
  amount: number;
  transaction_id: string;
  screenshot_url?: string | null;
}

interface PaymentResponse {
  id: string;
  status: string;
  transaction_id: string;
}

interface PaymentInstructionsProps {
  applicationId: string;
  feeAmount: number;
  trackingId: string | null;
  /** 'Payment Pending' | 'Payment Rejected' */
  currentStatus: string;
  rejectionReason?: string | null;
  onSuccess: () => void;
}

/* ─── Helper ─────────────────────────────────────────────── */

function useCopyToClipboard() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    });
  };
  return { copy, copiedKey };
}

/* ─── Component ──────────────────────────────────────────── */

export function PaymentInstructions({
  applicationId,
  feeAmount,
  trackingId,
  currentStatus,
  rejectionReason,
  onSuccess,
}: PaymentInstructionsProps) {
  const { copy, copiedKey } = useCopyToClipboard();

  const [selectedMethod, setSelectedMethod] = useState<'bKash' | 'Nagad' | null>(null);
  const [txid, setTxid] = useState('');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null);
  const [uploadingScreenshot, setUploadingScreenshot] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  /* ── Fetch union payment settings ── */
  const { data: settings, isLoading: settingsLoading } = useQuery<UnionSettings>({
    queryKey: ['union-settings'],
    queryFn: () => apiClient.get<UnionSettings>('/unions/settings'),
  });

  /* ── Submit payment TxID ── */
  const mutation = useMutation({
    mutationFn: (payload: PaymentSubmitPayload) =>
      apiClient.post<PaymentResponse>('/payments', payload),
    onSuccess: () => {
      setSubmitSuccess(true);
      setSubmitError(null);
      setTimeout(() => onSuccess(), 1800);
    },
    onError: (err: Error) => {
      setSubmitError(err.message || 'Failed to submit payment. Please try again.');
    },
  });

  /* ── File picker with secure backend upload ── */
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Enforce 5MB limit on the client side
    const maxSizeBytes = 5 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      setSubmitError('File size exceeds the maximum allowed 5MB limit.');
      return;
    }

    setSubmitError(null);
    setScreenshotFile(file);

    // Create local preview immediately
    const reader = new FileReader();
    reader.onload = (ev) => {
      setScreenshotPreview(ev.target?.result as string);
    };
    reader.readAsDataURL(file);

    // Upload to secure backend storage
    setUploadingScreenshot(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await apiClient.post<{ screenshot_url: string }>('/payments/screenshot', formData);
      setScreenshotUrl(response.screenshot_url);
    } catch (err: any) {
      setSubmitError(err.message || 'Failed to upload screenshot. Please try again.');
      setScreenshotFile(null);
      setScreenshotPreview(null);
      setScreenshotUrl(null);
    } finally {
      setUploadingScreenshot(false);
    }
  };

  /* ── Validation & submit ── */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!selectedMethod) {
      setSubmitError('Please select a payment method (bKash or Nagad).');
      return;
    }
    if (!txid.trim()) {
      setSubmitError('Transaction ID (TxID) is required.');
      return;
    }
    if (txid.trim().length < 8) {
      setSubmitError('Transaction ID must be at least 8 characters.');
      return;
    }
    if (settings?.payment_screenshot_required && !screenshotUrl) {
      setSubmitError('A payment screenshot is required by this Union Parishad.');
      return;
    }

    mutation.mutate({
      application_id: applicationId,
      method: selectedMethod,
      amount: feeAmount,
      transaction_id: txid.trim(),
      screenshot_url: screenshotUrl ?? null,
    });
  };

  /* ── Guard: no fee ── */
  if (feeAmount <= 0) return null;

  const isRejected = currentStatus === 'Payment Rejected';
  const accountNumber =
    selectedMethod === 'bKash'
      ? settings?.bkash_number
      : selectedMethod === 'Nagad'
      ? settings?.nagad_number
      : null;

  return (
    <div className="pi-root">

      {/* ── Status Banner ── */}
      {isRejected && (
        <div className="pi-alert pi-alert--danger">
          <AlertTriangle size={15} />
          <div>
            <p className="pi-alert-title">Previous payment was rejected</p>
            {rejectionReason && (
              <p className="pi-alert-desc">Reason: {rejectionReason}</p>
            )}
            <p className="pi-alert-desc">Please submit a new, correct transaction ID below.</p>
          </div>
        </div>
      )}

      {/* ── Amount Card ── */}
      <div className="pi-amount-card">
        <div className="pi-amount-label">
          <ShieldCheck size={14} /> Amount to Pay
        </div>
        <div className="pi-amount-value">
          ৳ {feeAmount.toLocaleString('en-BD', { minimumFractionDigits: 2 })}
        </div>
        <div className="pi-amount-sub">BDT — Government service fee</div>
        {trackingId && (
          <div className="pi-amount-ref">
            <span>Ref:</span>
            <code>{trackingId}</code>
            <button
              type="button"
              className="pi-copy-btn"
              onClick={() => copy(trackingId, 'ref')}
              title="Copy tracking ID"
            >
              {copiedKey === 'ref' ? <CheckCircle2 size={12} /> : <Copy size={12} />}
            </button>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="pi-form">

        {/* ── Step 1: Choose Method ── */}
        <div className="pi-section">
          <p className="pi-step-label"><span className="pi-step-num">1</span> Choose Payment Method</p>

          {settingsLoading ? (
            <div className="pi-skeleton" />
          ) : (
            <div className="pi-methods">
              {settings?.bkash_number ? (
                <button
                  type="button"
                  id="method-bkash"
                  className={`pi-method-btn pi-method-btn--bkash ${selectedMethod === 'bKash' ? 'active' : ''}`}
                  onClick={() => setSelectedMethod('bKash')}
                >
                  <span className="pi-method-badge bkash">bKash</span>
                  <span className="pi-method-number">{settings.bkash_number}</span>
                  {selectedMethod === 'bKash' && <CheckCircle2 size={16} className="pi-method-check" />}
                </button>
              ) : null}

              {settings?.nagad_number ? (
                <button
                  type="button"
                  id="method-nagad"
                  className={`pi-method-btn pi-method-btn--nagad ${selectedMethod === 'Nagad' ? 'active' : ''}`}
                  onClick={() => setSelectedMethod('Nagad')}
                >
                  <span className="pi-method-badge nagad">Nagad</span>
                  <span className="pi-method-number">{settings.nagad_number}</span>
                  {selectedMethod === 'Nagad' && <CheckCircle2 size={16} className="pi-method-check" />}
                </button>
              ) : null}

              {!settings?.bkash_number && !settings?.nagad_number && (
                <div className="pi-no-accounts">
                  <AlertTriangle size={16} />
                  <span>No payment accounts have been configured by this Union Parishad yet. Please contact the office.</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Step 2: Send Money (shown once method selected) ── */}
        {selectedMethod && accountNumber && (
          <div className="pi-section pi-section--highlight">
            <p className="pi-step-label"><span className="pi-step-num">2</span> Send ৳{feeAmount.toFixed(2)} to this {selectedMethod} account</p>

            <div className="pi-account-box">
              <div className="pi-account-label">{selectedMethod} Personal / Merchant</div>
              <div className="pi-account-num-row">
                <span className="pi-account-num">{accountNumber}</span>
                <button
                  type="button"
                  className={`pi-copy-num-btn ${copiedKey === 'account' ? 'copied' : ''}`}
                  onClick={() => copy(accountNumber, 'account')}
                >
                  {copiedKey === 'account' ? (
                    <><CheckCircle2 size={13} /> Copied!</>
                  ) : (
                    <><Copy size={13} /> Copy Number</>
                  )}
                </button>
              </div>
              {trackingId && (
                <div className="pi-account-hint">
                  <Info size={12} /> Add reference note: <strong>{trackingId}</strong> when sending
                </div>
              )}
            </div>

            {/* Collapsible instructions */}
            {settings?.payment_instructions && (
              <div className="pi-instructions-wrap">
                <button
                  type="button"
                  className="pi-instructions-toggle"
                  onClick={() => setShowInstructions(!showInstructions)}
                >
                  <Info size={14} />
                  <span>Payment Instructions</span>
                  {showInstructions ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
                {showInstructions && (
                  <div className="pi-instructions-body">
                    {settings.payment_instructions}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── Step 3: Screenshot Upload ── */}
        {selectedMethod && (settings?.payment_screenshot_required || screenshotFile) && (
          <div className="pi-section">
            <p className="pi-step-label">
              <span className="pi-step-num">3</span>
              Upload Payment Screenshot
              {settings?.payment_screenshot_required ? (
                <span className="pi-required-badge">Required</span>
              ) : (
                <span className="pi-optional-badge">Optional</span>
              )}
            </p>

            <div
              className={`pi-upload-zone ${screenshotPreview ? 'pi-upload-zone--has-file' : ''} ${uploadingScreenshot ? 'pi-upload-zone--uploading' : ''}`}
              onClick={() => {
                if (!uploadingScreenshot) {
                  fileInputRef.current?.click();
                }
              }}
              style={{ pointerEvents: uploadingScreenshot ? 'none' : 'auto' }}
            >
              {uploadingScreenshot ? (
                <>
                  <RefreshCw size={28} className="pi-upload-icon pi-spin" />
                  <p className="pi-upload-label">Uploading screenshot to secure storage...</p>
                </>
              ) : screenshotPreview ? (
                <img src={screenshotPreview} alt="Payment screenshot" className="pi-screenshot-preview" />
              ) : (
                <>
                  <Camera size={28} className="pi-upload-icon" />
                  <p className="pi-upload-label">Tap to upload screenshot</p>
                  <p className="pi-upload-hint">JPG, PNG or WEBP — Max 5MB</p>
                </>
              )}
            </div>
            {screenshotFile && (
              <p className="pi-file-name">
                <CheckCircle2 size={12} /> {screenshotFile.name}
              </p>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
          </div>
        )}

        {/* ── Step 4: Enter TxID ── */}
        {selectedMethod && (
          <div className="pi-section">
            <p className="pi-step-label">
              <span className="pi-step-num">{settings?.payment_screenshot_required ? '4' : '3'}</span>
              Enter Transaction ID (TxID)
            </p>

            <div className="pi-txid-requirements">
              <p className="pi-txid-req-title"><Hash size={13} /> TxID Requirements</p>
              <ul className="pi-txid-req-list">
                <li>Copy from your {selectedMethod} SMS / app notification</li>
                <li>Usually 8–12 characters (letters and numbers)</li>
                <li>Example: <code>8N7X3KPQ12</code></li>
                <li>Each TxID can only be submitted once</li>
              </ul>
            </div>

            <label htmlFor="txid-input" className="pi-txid-label">
              {selectedMethod} Transaction ID
            </label>
            <div className="pi-txid-input-wrap">
              <Hash size={15} className="pi-txid-prefix-icon" />
              <input
                id="txid-input"
                type="text"
                value={txid}
                onChange={(e) => setTxid(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                placeholder="E.g. 8N7X3KPQ12"
                className="pi-txid-input"
                maxLength={20}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
              />
              {txid.length >= 8 && (
                <CheckCircle2 size={16} className="pi-txid-valid-icon" />
              )}
            </div>
            <p className="pi-txid-char-count">{txid.length}/20 characters</p>
          </div>
        )}

        {/* ── Error / Success Banners ── */}
        {submitError && (
          <div className="pi-alert pi-alert--danger">
            <AlertTriangle size={14} />
            <span>{submitError}</span>
          </div>
        )}
        {submitSuccess && (
          <div className="pi-alert pi-alert--success">
            <CheckCircle2 size={14} />
            <span>Payment submitted! Your application will be updated once the Parishad verifies it.</span>
          </div>
        )}

        {/* ── Submit ── */}
        {selectedMethod && !submitSuccess && (
          <button
            type="submit"
            id="submit-payment-btn"
            className="pi-submit-btn"
            disabled={mutation.isPending || uploadingScreenshot || !txid || txid.length < 8}
          >
            {mutation.isPending ? (
              <><RefreshCw size={16} className="pi-spin" /> Submitting…</>
            ) : uploadingScreenshot ? (
              <><RefreshCw size={16} className="pi-spin" /> Uploading Screenshot…</>
            ) : (
              <>Submit Payment <ArrowRight size={16} /></>
            )}
          </button>
        )}

      </form>

      <style>{`
        .pi-root {
          display: flex;
          flex-direction: column;
          gap: 16px;
          background: var(--pi-page-bg);
          --pi-page-bg: #F0F9F5;
          --pi-surface: #FFFFFF;
          --pi-surface-alt: #E8EFEB;
          --pi-border: #CBD8D2;
          --pi-border-strong: #B8CAC1;
          --pi-primary: #16805B;
          --pi-primary-dark: #116344;
          --pi-primary-light: #E8F5EF;
          --pi-text: #12372A;
          --pi-text-secondary: #52665D;
          --pi-label: #1F3D33;
          --pi-input: #17211D;
          --pi-placeholder: #8A9992;
          --pi-disabled: #94A39C;
          --pi-bkash: #E2136E;
          --pi-bkash-dark: #B10D56;
          --pi-bkash-light: #FFF1F7;
          --pi-nagad: #F7941D;
          --pi-nagad-dark: #C66A00;
          --pi-nagad-light: #FFF7EA;
        }

        /* Amount Card */
        .pi-amount-card {
          background: var(--pi-surface);
          border: 1px solid var(--pi-border);
          border-radius: 14px;
          padding: 20px 22px;
          text-align: center;
          box-shadow: 0 6px 18px rgba(18,55,42,0.05);
        }
        .pi-amount-label {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--pi-primary-dark);
          margin-bottom: 8px;
        }
        .pi-amount-value {
          font-size: 38px;
          font-weight: 900;
          color: var(--pi-primary);
          line-height: 1;
          font-family: var(--font-heading, 'Outfit', sans-serif);
          letter-spacing: -0.01em;
        }
        .pi-amount-sub {
          font-size: 11px;
          color: var(--pi-text-secondary);
          margin-top: 4px;
        }
        .pi-amount-ref {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          margin-top: 10px;
          background: var(--pi-surface-alt);
          border: 1px solid var(--pi-border);
          border-radius: 6px;
          padding: 4px 10px;
          font-size: 11px;
          color: var(--pi-text-secondary);
        }
        .pi-amount-ref code {
          font-family: monospace;
          color: var(--pi-primary-dark);
          font-weight: 700;
          letter-spacing: 0.05em;
        }
        .pi-copy-btn {
          background: none;
          border: none;
          cursor: pointer;
          color: var(--pi-text-secondary);
          padding: 0;
          display: flex;
          align-items: center;
          transition: color 0.2s;
        }
        .pi-copy-btn:hover { color: var(--pi-primary); }

        /* Section */
        .pi-form { display: flex; flex-direction: column; gap: 14px; }
        .pi-section {
          background: var(--pi-surface);
          border: 1px solid var(--pi-border);
          border-radius: 12px;
          padding: 16px 18px;
          box-shadow: 0 6px 18px rgba(18,55,42,0.04);
        }
        .pi-section--highlight {
          background: var(--pi-primary-light);
          border-color: rgba(22,128,91,0.24);
        }
        .pi-step-label {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          font-weight: 700;
          color: var(--pi-text);
          margin: 0 0 14px;
        }
        .pi-step-num {
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--pi-primary), var(--pi-primary-dark));
          color: #fff;
          font-size: 11px;
          font-weight: 900;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .pi-required-badge {
          margin-left: auto;
          font-size: 10px;
          font-weight: 700;
          padding: 2px 8px;
          border-radius: 999px;
          background: #FDECEC;
          color: #B42318;
          border: 1px solid #F3C7C3;
        }
        .pi-optional-badge {
          margin-left: auto;
          font-size: 10px;
          font-weight: 600;
          padding: 2px 8px;
          border-radius: 999px;
          background: #E8EFEB;
          color: var(--pi-text-secondary);
          border: 1px solid var(--pi-border);
        }

        /* Method buttons */
        .pi-methods { display: flex; flex-direction: column; gap: 10px; }
        .pi-method-btn {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          padding: 14px 16px;
          border-radius: 10px;
          border: 1px solid var(--pi-border);
          background: var(--pi-surface);
          cursor: pointer;
          text-align: left;
          transition: all 0.2s;
          position: relative;
          color: var(--pi-text-secondary);
          box-shadow: 0 4px 12px rgba(18,55,42,0.04);
        }
        .pi-method-btn--bkash.active {
          border-color: var(--pi-bkash);
          background: var(--pi-bkash-light);
        }
        .pi-method-btn--nagad.active {
          border-color: var(--pi-nagad);
          background: var(--pi-nagad-light);
        }
        .pi-method-btn:hover { transform: translateY(-1px); border-color: var(--pi-border-strong); }
        .pi-method-badge {
          font-size: 11px;
          font-weight: 800;
          padding: 3px 10px;
          border-radius: 6px;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          flex-shrink: 0;
        }
        .pi-method-badge.bkash {
          background: #FFF1F7;
          color: var(--pi-bkash-dark);
          border: 1px solid rgba(226,19,110,0.28);
        }
        .pi-method-badge.nagad {
          background: #FFF7EA;
          color: var(--pi-nagad-dark);
          border: 1px solid rgba(247,148,29,0.28);
        }
        .pi-method-number {
          font-size: 15px;
          font-weight: 700;
          font-family: 'JetBrains Mono', monospace;
          color: var(--pi-input);
          letter-spacing: 0.06em;
          flex: 1;
        }
        .pi-method-check { color: var(--pi-primary); margin-left: auto; }
        .pi-no-accounts {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 14px;
          border-radius: 10px;
          background: #FFF9EC;
          border: 1px solid #F2E0B0;
          color: #8A5A00;
          font-size: 13px;
        }

        /* Account box */
        .pi-account-box {
          background: var(--pi-surface);
          border: 1px solid var(--pi-border);
          border-radius: 10px;
          padding: 14px 16px;
          margin-bottom: 12px;
          box-shadow: 0 4px 12px rgba(18,55,42,0.04);
        }
        .pi-account-label {
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.07em;
          color: var(--pi-label);
          margin-bottom: 8px;
        }
        .pi-account-num-row {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }
        .pi-account-num {
          font-size: 22px;
          font-weight: 900;
          font-family: 'JetBrains Mono', monospace;
          color: var(--pi-input);
          letter-spacing: 0.06em;
        }
        .pi-copy-num-btn {
          display: flex;
          align-items: center;
          gap: 5px;
          padding: 6px 12px;
          border-radius: 7px;
          border: 1px solid var(--pi-border);
          background: var(--pi-surface-alt);
          color: var(--pi-text-secondary);
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          white-space: nowrap;
        }
        .pi-copy-num-btn:hover { background: #E3EAE6; color: var(--pi-text); }
        .pi-copy-num-btn.copied { background: var(--pi-primary-light); color: var(--pi-primary-dark); border-color: rgba(22,128,91,0.25); }
        .pi-account-hint {
          display: flex;
          align-items: center;
          gap: 5px;
          margin-top: 8px;
          font-size: 11px;
          color: var(--pi-text-secondary);
        }
        .pi-account-hint strong { color: var(--pi-text); }

        /* Instructions collapsible */
        .pi-instructions-wrap { margin-top: 4px; }
        .pi-instructions-toggle {
          display: flex;
          align-items: center;
          gap: 7px;
          background: none;
          border: none;
          color: var(--pi-primary);
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          padding: 6px 0;
          width: 100%;
          text-align: left;
          transition: color 0.2s;
        }
        .pi-instructions-toggle:hover { color: var(--pi-primary-dark); }
        .pi-instructions-body {
          margin-top: 8px;
          padding: 12px 14px;
          background: #F8FBF9;
          border: 1px solid var(--pi-border);
          border-radius: 8px;
          font-size: 13px;
          color: var(--pi-text-secondary);
          line-height: 1.7;
          white-space: pre-wrap;
        }

        /* Upload */
        .pi-upload-zone {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 24px;
          border: 2px dashed var(--pi-border);
          border-radius: 10px;
          cursor: pointer;
          transition: all 0.2s;
          min-height: 120px;
          background: var(--pi-surface);
        }
        .pi-upload-zone:hover { border-color: var(--pi-primary); background: #F8FBF9; }
        .pi-upload-zone--has-file { border-color: rgba(22,128,91,0.35); padding: 8px; }
        .pi-upload-icon { color: var(--pi-text-secondary); margin-bottom: 8px; }
        .pi-upload-label { font-size: 13px; font-weight: 600; color: var(--pi-text); margin: 0 0 4px; }
        .pi-upload-hint { font-size: 11px; color: var(--pi-text-secondary); margin: 0; }
        .pi-screenshot-preview {
          max-width: 100%;
          max-height: 200px;
          border-radius: 8px;
          object-fit: contain;
        }
        .pi-file-name {
          display: flex;
          align-items: center;
          gap: 6px;
          margin: 8px 0 0;
          font-size: 11px;
          color: var(--pi-primary);
        }
        .pi-skeleton {
          height: 56px;
          border-radius: 10px;
          background: linear-gradient(90deg, #F2F6F3 25%, #E4ECE7 50%, #F2F6F3 75%);
          background-size: 200% 100%;
          animation: pi-shimmer 1.4s infinite;
        }
        @keyframes pi-shimmer { to { background-position: -200% 0; } }

        /* TxID */
        .pi-txid-requirements {
          background: #F8FBF9;
          border: 1px solid var(--pi-border);
          border-radius: 9px;
          padding: 12px 14px;
          margin-bottom: 12px;
        }
        .pi-txid-req-title {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--pi-primary-dark);
          margin: 0 0 8px;
        }
        .pi-txid-req-list {
          margin: 0;
          padding: 0 0 0 16px;
          font-size: 12px;
          color: var(--pi-text-secondary);
          line-height: 1.8;
        }
        .pi-txid-req-list code {
          font-family: monospace;
          background: var(--pi-surface-alt);
          padding: 1px 5px;
          border-radius: 4px;
          color: var(--pi-primary-dark);
          font-size: 11px;
        }
        .pi-txid-label {
          display: block;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--pi-label);
          margin-bottom: 8px;
        }
        .pi-txid-input-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }
        .pi-txid-prefix-icon {
          position: absolute;
          left: 14px;
          color: var(--pi-text-secondary);
          pointer-events: none;
        }
        .pi-txid-input {
          width: 100%;
          background: #FFFFFF;
          border: 1px solid var(--pi-border);
          border-radius: 10px;
          padding: 13px 44px;
          font-size: 18px;
          font-weight: 800;
          font-family: 'JetBrains Mono', monospace;
          color: var(--pi-input);
          letter-spacing: 0.12em;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s;
          text-transform: uppercase;
          box-sizing: border-box;
        }
        .pi-txid-input:focus { border-color: var(--pi-primary); box-shadow: 0 0 0 3px rgba(22,128,91,0.12); }
        .pi-txid-input::placeholder { color: var(--pi-placeholder); font-weight: 400; letter-spacing: 0; }
        .pi-txid-valid-icon {
          position: absolute;
          right: 14px;
          color: var(--pi-primary);
          pointer-events: none;
        }
        .pi-txid-char-count {
          font-size: 11px;
          color: var(--pi-text-secondary);
          text-align: right;
          margin: 6px 0 0;
        }

        /* Alert */
        .pi-alert {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 12px 14px;
          border-radius: 10px;
          font-size: 13px;
          line-height: 1.5;
        }
        .pi-alert--danger {
          background: #FFF7F7;
          border: 1px solid #F5C7C5;
          color: #9F1D1D;
        }
        .pi-alert--success {
          background: #F1FAF5;
          border: 1px solid #CDE7D8;
          color: var(--pi-primary-dark);
        }
        .pi-alert-title { font-weight: 700; margin: 0 0 2px; color: inherit; }
        .pi-alert-desc { margin: 0; font-size: 12px; opacity: 0.92; color: inherit; }

        /* Submit */
        .pi-submit-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          padding: 15px;
          border-radius: 12px;
          background: var(--pi-primary);
          color: #fff;
          font-size: 15px;
          font-weight: 800;
          border: none;
          cursor: pointer;
          transition: background 0.2s, transform 0.15s, box-shadow 0.2s, opacity 0.2s;
          box-shadow: 0 6px 18px rgba(22,128,91,0.22);
          letter-spacing: 0.01em;
        }
        .pi-submit-btn:hover:not(:disabled) {
          background: var(--pi-primary-dark);
          transform: translateY(-1px);
          box-shadow: 0 8px 22px rgba(22,128,91,0.26);
        }
        .pi-submit-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; box-shadow: none; }
        .pi-spin { animation: spin 1s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
