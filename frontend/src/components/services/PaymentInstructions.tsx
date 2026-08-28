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
        }

        /* Amount Card */
        .pi-amount-card {
          background: linear-gradient(135deg, rgba(16,185,129,0.12) 0%, rgba(5,150,105,0.08) 100%);
          border: 1px solid rgba(16,185,129,0.3);
          border-radius: 14px;
          padding: 20px 22px;
          text-align: center;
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
          color: #10b981;
          margin-bottom: 8px;
        }
        .pi-amount-value {
          font-size: 38px;
          font-weight: 900;
          color: #10b981;
          line-height: 1;
          font-family: var(--font-heading, 'Outfit', sans-serif);
          letter-spacing: -0.01em;
        }
        .pi-amount-sub {
          font-size: 11px;
          color: #6b7280;
          margin-top: 4px;
        }
        .pi-amount-ref {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          margin-top: 10px;
          background: rgba(0,0,0,0.2);
          border-radius: 6px;
          padding: 4px 10px;
          font-size: 11px;
          color: #8b9ab0;
        }
        .pi-amount-ref code {
          font-family: monospace;
          color: #10b981;
          font-weight: 700;
          letter-spacing: 0.05em;
        }
        .pi-copy-btn {
          background: none;
          border: none;
          cursor: pointer;
          color: #6b7280;
          padding: 0;
          display: flex;
          align-items: center;
          transition: color 0.2s;
        }
        .pi-copy-btn:hover { color: #10b981; }

        /* Section */
        .pi-form { display: flex; flex-direction: column; gap: 14px; }
        .pi-section {
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 12px;
          padding: 16px 18px;
        }
        .pi-section--highlight {
          background: rgba(16,185,129,0.05);
          border-color: rgba(16,185,129,0.2);
        }
        .pi-step-label {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          font-weight: 700;
          color: #e2e8f0;
          margin: 0 0 14px;
        }
        .pi-step-num {
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: linear-gradient(135deg, #10b981, #059669);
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
          background: rgba(239,68,68,0.15);
          color: #f87171;
          border: 1px solid rgba(239,68,68,0.3);
        }
        .pi-optional-badge {
          margin-left: auto;
          font-size: 10px;
          font-weight: 600;
          padding: 2px 8px;
          border-radius: 999px;
          background: rgba(100,116,139,0.15);
          color: #94a3b8;
          border: 1px solid rgba(100,116,139,0.3);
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
          border: 2px solid rgba(255,255,255,0.1);
          background: rgba(255,255,255,0.04);
          cursor: pointer;
          text-align: left;
          transition: all 0.2s;
          position: relative;
        }
        .pi-method-btn--bkash.active {
          border-color: #e70076;
          background: rgba(231,0,118,0.08);
        }
        .pi-method-btn--nagad.active {
          border-color: #ff8a00;
          background: rgba(255,138,0,0.08);
        }
        .pi-method-btn:hover { transform: translateY(-1px); border-color: rgba(255,255,255,0.25); }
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
          background: rgba(231,0,118,0.2);
          color: #e70076;
          border: 1px solid rgba(231,0,118,0.35);
        }
        .pi-method-badge.nagad {
          background: rgba(255,138,0,0.2);
          color: #ff8a00;
          border: 1px solid rgba(255,138,0,0.35);
        }
        .pi-method-number {
          font-size: 15px;
          font-weight: 700;
          font-family: 'JetBrains Mono', monospace;
          color: #e2e8f0;
          letter-spacing: 0.06em;
          flex: 1;
        }
        .pi-method-check { color: #10b981; margin-left: auto; }
        .pi-no-accounts {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 14px;
          border-radius: 10px;
          background: rgba(234,179,8,0.08);
          border: 1px solid rgba(234,179,8,0.25);
          color: #fbbf24;
          font-size: 13px;
        }

        /* Account box */
        .pi-account-box {
          background: rgba(0,0,0,0.25);
          border-radius: 10px;
          padding: 14px 16px;
          margin-bottom: 12px;
        }
        .pi-account-label {
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.07em;
          color: #6b7280;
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
          color: #f8fafc;
          letter-spacing: 0.1em;
        }
        .pi-copy-num-btn {
          display: flex;
          align-items: center;
          gap: 5px;
          padding: 6px 12px;
          border-radius: 7px;
          border: 1px solid rgba(255,255,255,0.15);
          background: rgba(255,255,255,0.06);
          color: #94a3b8;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          white-space: nowrap;
        }
        .pi-copy-num-btn:hover { background: rgba(255,255,255,0.1); color: #e2e8f0; }
        .pi-copy-num-btn.copied { background: rgba(16,185,129,0.15); color: #34d399; border-color: rgba(16,185,129,0.3); }
        .pi-account-hint {
          display: flex;
          align-items: center;
          gap: 5px;
          margin-top: 8px;
          font-size: 11px;
          color: #6b7280;
        }
        .pi-account-hint strong { color: #94a3b8; }

        /* Instructions collapsible */
        .pi-instructions-wrap { margin-top: 4px; }
        .pi-instructions-toggle {
          display: flex;
          align-items: center;
          gap: 7px;
          background: none;
          border: none;
          color: #6b9acd;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          padding: 6px 0;
          width: 100%;
          text-align: left;
          transition: color 0.2s;
        }
        .pi-instructions-toggle:hover { color: #93c5fd; }
        .pi-instructions-body {
          margin-top: 8px;
          padding: 12px 14px;
          background: rgba(99,179,237,0.07);
          border: 1px solid rgba(99,179,237,0.2);
          border-radius: 8px;
          font-size: 13px;
          color: #94a3b8;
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
          border: 2px dashed rgba(255,255,255,0.15);
          border-radius: 10px;
          cursor: pointer;
          transition: all 0.2s;
          min-height: 120px;
          background: rgba(0,0,0,0.15);
        }
        .pi-upload-zone:hover { border-color: #10b981; background: rgba(16,185,129,0.06); }
        .pi-upload-zone--has-file { border-color: rgba(16,185,129,0.4); padding: 8px; }
        .pi-upload-icon { color: #4b5563; margin-bottom: 8px; }
        .pi-upload-label { font-size: 13px; font-weight: 600; color: #8b9ab0; margin: 0 0 4px; }
        .pi-upload-hint { font-size: 11px; color: #4b5563; margin: 0; }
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
          color: #34d399;
        }
        .pi-skeleton {
          height: 56px;
          border-radius: 10px;
          background: linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.04) 75%);
          background-size: 200% 100%;
          animation: pi-shimmer 1.4s infinite;
        }
        @keyframes pi-shimmer { to { background-position: -200% 0; } }

        /* TxID */
        .pi-txid-requirements {
          background: rgba(234,179,8,0.07);
          border: 1px solid rgba(234,179,8,0.2);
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
          color: #fbbf24;
          margin: 0 0 8px;
        }
        .pi-txid-req-list {
          margin: 0;
          padding: 0 0 0 16px;
          font-size: 12px;
          color: #8b9ab0;
          line-height: 1.8;
        }
        .pi-txid-req-list code {
          font-family: monospace;
          background: rgba(0,0,0,0.25);
          padding: 1px 5px;
          border-radius: 4px;
          color: #fbbf24;
          font-size: 11px;
        }
        .pi-txid-label {
          display: block;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: #6b7280;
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
          color: #4b5563;
          pointer-events: none;
        }
        .pi-txid-input {
          width: 100%;
          background: rgba(0,0,0,0.25);
          border: 2px solid rgba(255,255,255,0.1);
          border-radius: 10px;
          padding: 13px 44px;
          font-size: 18px;
          font-weight: 800;
          font-family: 'JetBrains Mono', monospace;
          color: #f8fafc;
          letter-spacing: 0.12em;
          outline: none;
          transition: border-color 0.2s;
          text-transform: uppercase;
          box-sizing: border-box;
        }
        .pi-txid-input:focus { border-color: #10b981; box-shadow: 0 0 0 3px rgba(16,185,129,0.15); }
        .pi-txid-input::placeholder { color: #374151; font-weight: 400; letter-spacing: 0; }
        .pi-txid-valid-icon {
          position: absolute;
          right: 14px;
          color: #10b981;
          pointer-events: none;
        }
        .pi-txid-char-count {
          font-size: 11px;
          color: #4b5563;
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
          background: rgba(239,68,68,0.1);
          border: 1px solid rgba(239,68,68,0.25);
          color: #fca5a5;
        }
        .pi-alert--success {
          background: rgba(16,185,129,0.1);
          border: 1px solid rgba(16,185,129,0.25);
          color: #6ee7b7;
        }
        .pi-alert-title { font-weight: 700; margin: 0 0 2px; }
        .pi-alert-desc { margin: 0; font-size: 12px; opacity: 0.8; }

        /* Submit */
        .pi-submit-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          padding: 15px;
          border-radius: 12px;
          background: linear-gradient(135deg, #10b981, #059669);
          color: #fff;
          font-size: 15px;
          font-weight: 800;
          border: none;
          cursor: pointer;
          transition: opacity 0.2s, transform 0.15s;
          box-shadow: 0 4px 20px rgba(16,185,129,0.35);
          letter-spacing: 0.01em;
        }
        .pi-submit-btn:hover:not(:disabled) { opacity: 0.9; transform: translateY(-2px); }
        .pi-submit-btn:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }
        .pi-spin { animation: spin 1s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
