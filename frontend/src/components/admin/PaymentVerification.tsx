import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FileCheck,
  Clock,
  AlertCircle,
  Copy,
  CheckCircle2,
  XCircle,
  Search,
  ArrowRight,
  Camera,
  RefreshCw,
  Info,
  Calendar
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { StatusBadge } from './StatusBadge';
import { Modal } from './Modal';
import { Pagination } from './Pagination';

/* ─── Types ─────────────────────────────────────────────── */

interface CitizenCompact {
  id: string;
  phone: string;
  profile: {
    full_name_en: string;
    full_name_bn: string;
    nid: string | null;
  } | null;
}

interface ApplicationCompact {
  id: string;
  tracking_id: string | null;
  current_status: string;
  schema_snapshot: {
    title_en: string;
    title_bn: string;
  };
  citizen: CitizenCompact;
}

interface PaymentRecord {
  id: string;
  application_id: string;
  method: string;
  amount: number;
  transaction_id: string;
  screenshot_url: string | null;
  status: 'Pending' | 'Verified' | 'Rejected';
  submitted_at: string;
  verified_at: string | null;
  rejection_reason: string | null;
  application: ApplicationCompact | null;
}

export function PaymentVerification() {
  const queryClient = useQueryClient();

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMethod, setFilterMethod] = useState('');
  const [filterStatus, setFilterStatus] = useState<'Pending' | 'Verified' | 'Rejected' | ''>('');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Modal / Action states
  const [selectedScreenshot, setSelectedScreenshot] = useState<string | null>(null);
  const [resolvingPayment, setResolvingPayment] = useState<PaymentRecord | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionType, setActionType] = useState<'Verify' | 'Reject' | null>(null);
  const [copiedTxid, setCopiedTxid] = useState<string | null>(null);

  // Fetch payments list
  const { data: payments = [], isLoading, error, refetch } = useQuery<PaymentRecord[]>({
    queryKey: ['admin-payments'],
    queryFn: () => apiClient.get<PaymentRecord[]>('/payments'),
    refetchInterval: 15000, // refresh every 15s to keep list live
  });

  // Verify / Reject mutation
  const resolveMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { status: 'Verified' | 'Rejected'; rejection_reason?: string } }) =>
      apiClient.patch<PaymentRecord>(`/payments/${id}/verify`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-payments'] });
      setResolvingPayment(null);
      setRejectionReason('');
      setActionType(null);
    },
  });

  // Copy helper
  const handleCopyTxid = (txid: string) => {
    navigator.clipboard.writeText(txid).then(() => {
      setCopiedTxid(txid);
      setTimeout(() => setCopiedTxid(null), 2000);
    });
  };

  // Filter payment records
  const filteredPayments = payments.filter((payment) => {
    const app = payment.application;
    const citizenName = app?.citizen.profile?.full_name_en || app?.citizen.profile?.full_name_bn || '';
    const citizenPhone = app?.citizen.phone || '';
    const trackingId = app?.tracking_id || '';
    const serviceName = app?.schema_snapshot.title_en || app?.schema_snapshot.title_bn || '';
    const txid = payment.transaction_id || '';

    const matchesSearch =
      citizenName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      citizenPhone.includes(searchTerm) ||
      trackingId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      serviceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      txid.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesMethod = filterMethod ? payment.method === filterMethod : true;
    const matchesStatus = filterStatus 
      ? payment.status.toUpperCase() === filterStatus.toUpperCase() 
      : true;

    return matchesSearch && matchesMethod && matchesStatus;
  });

  // Pagination calculation
  const totalItems = filteredPayments.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedPayments = filteredPayments.slice(startIndex, startIndex + itemsPerPage);

  // Status stats
  const pendingCount = payments.filter(p => p.status === 'Pending' || p.status === 'PENDING').length;
  const verifiedCount = payments.filter(p => p.status === 'Verified' || p.status === 'VERIFIED').length;
  const rejectedCount = payments.filter(p => p.status === 'Rejected' || p.status === 'REJECTED').length;

  const handleActionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingPayment || !actionType) return;

    if (actionType === 'Reject') {
      if (rejectionReason.trim().length < 10) {
        alert('Please specify a rejection reason of at least 10 characters.');
        return;
      }
      resolveMutation.mutate({
        id: resolvingPayment.id,
        payload: {
          status: 'Rejected',
          rejection_reason: rejectionReason.trim(),
        },
      });
    } else {
      resolveMutation.mutate({
        id: resolvingPayment.id,
        payload: {
          status: 'Verified',
        },
      });
    }
  };

  return (
    <div className="payv-root">
      
      {/* ── Page Header ── */}
      <div className="payv-header">
        <div>
          <h1 className="payv-title">Payment Verification</h1>
          <p className="payv-subtitle">Verify manual mobile financial service transactions (bKash / Nagad)</p>
        </div>
        <button className="payv-refresh-btn" onClick={() => refetch()} title="Sync manually">
          <RefreshCw size={16} className={isLoading ? 'pi-spin' : ''} />
        </button>
      </div>

      {/* ── Metric Cards ── */}
      <div className="payv-metrics">
        <div className="payv-metric-card pending">
          <div className="payv-metric-icon pending">
            <Clock size={20} />
          </div>
          <div>
            <span className="payv-metric-label">Pending Verification</span>
            <p className="payv-metric-value">{pendingCount}</p>
          </div>
        </div>
        <div className="payv-metric-card verified">
          <div className="payv-metric-icon verified">
            <FileCheck size={20} />
          </div>
          <div>
            <span className="payv-metric-label">Verified Transactions</span>
            <p className="payv-metric-value">{verifiedCount}</p>
          </div>
        </div>
        <div className="payv-metric-card rejected">
          <div className="payv-metric-icon rejected">
            <XCircle size={20} />
          </div>
          <div>
            <span className="payv-metric-label">Rejected Submissions</span>
            <p className="payv-metric-value">{rejectedCount}</p>
          </div>
        </div>
      </div>

      {/* ── Main Panel ── */}
      <div className="payv-panel">
        
        {/* Controls Row */}
        <div className="payv-controls">
          {/* Search bar */}
          <div className="payv-search-wrapper">
            <Search className="payv-search-icon" size={16} />
            <input
              type="text"
              placeholder="Search by TxID, applicant, phone or tracking ID..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="payv-search-input"
            />
          </div>

          {/* Filters */}
          <div className="payv-filters-group">
            <select
              value={filterMethod}
              onChange={(e) => {
                setFilterMethod(e.target.value);
                setCurrentPage(1);
              }}
              className="payv-select"
            >
              <option value="">All MFS Methods</option>
              <option value="bKash">bKash</option>
              <option value="Nagad">Nagad</option>
              <option value="Rocket">Rocket</option>
            </select>

            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value as any);
                setCurrentPage(1);
              }}
              className="payv-select"
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending Review</option>
              <option value="Verified">Verified</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* Loading Spinner */}
        {isLoading && payments.length === 0 && (
          <div className="payv-loading-box">
            <RefreshCw className="pi-spin" size={24} />
            <span>Loading payment records…</span>
          </div>
        )}

        {/* Error Banner */}
        {error && (
          <div className="payv-error-box">
            <AlertCircle size={20} />
            <div>
              <p className="payv-error-title">Connection Error</p>
              <p className="payv-error-desc">Failed to fetch payment validation queue from server.</p>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && filteredPayments.length === 0 && (
          <div className="payv-empty-box">
            <Clock size={40} className="payv-empty-icon" />
            <h3>No payment records found</h3>
            <p>No transaction submissions match the selected status and search criteria.</p>
          </div>
        )}

        {/* Table representation */}
        {!isLoading && !error && filteredPayments.length > 0 && (
          <div className="payv-table-wrapper">
            <table className="payv-table">
              <thead>
                <tr>
                  <th>Submitted Time</th>
                  <th>Applicant</th>
                  <th>Service Application</th>
                  <th>Amount</th>
                  <th>MFS Method</th>
                  <th>Transaction ID</th>
                  <th>Screenshot</th>
                  {filterStatus === 'Pending' ? <th>Actions</th> : <th>Status / Action</th>}
                </tr>
              </thead>
              <tbody>
                {paginatedPayments.map((payment) => {
                  const app = payment.application;
                  const nameEn = app?.citizen.profile?.full_name_en || 'Citizen Applicant';
                  const phone = app?.citizen.phone || '';
                  const serviceName = app?.schema_snapshot.title_en || 'Service Offering';
                  const trackingId = app?.tracking_id || 'N/A';

                  return (
                    <tr key={payment.id}>
                      {/* Submitted Time */}
                      <td className="payv-td-date">
                        <div className="payv-cell-date">
                          <Calendar size={13} />
                          <span>{new Date(payment.submitted_at).toLocaleDateString()}</span>
                        </div>
                        <span className="payv-cell-time">{new Date(payment.submitted_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </td>

                      {/* Applicant details */}
                      <td>
                        <div className="payv-applicant-info">
                          <span className="payv-applicant-name">{nameEn}</span>
                          <span className="payv-applicant-phone">{phone}</span>
                        </div>
                      </td>

                      {/* Application Reference */}
                      <td>
                        <div className="payv-service-info">
                          <span className="payv-service-title">{serviceName}</span>
                          <span className="payv-service-tracking">Ref: <code>{trackingId}</code></span>
                        </div>
                      </td>

                      {/* Amount */}
                      <td className="payv-amount-cell">
                        ৳ {payment.amount.toFixed(2)}
                      </td>

                      {/* Method */}
                      <td>
                        <span className={`payv-method-badge ${payment.method.toLowerCase()}`}>
                          {payment.method}
                        </span>
                      </td>

                      {/* TXID */}
                      <td>
                        <div className="payv-txid-row">
                          <code className="payv-txid-text">{payment.transaction_id}</code>
                          <button
                            type="button"
                            className="payv-copy-btn"
                            onClick={() => handleCopyTxid(payment.transaction_id)}
                            title="Copy TxID"
                          >
                            {copiedTxid === payment.transaction_id ? (
                              <CheckCircle2 size={12} className="copied" />
                            ) : (
                              <Copy size={12} />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Screenshot */}
                      <td>
                        {payment.screenshot_url ? (
                          <button
                            type="button"
                            className="payv-screenshot-btn"
                            onClick={() => setSelectedScreenshot(payment.screenshot_url)}
                          >
                            <Camera size={14} />
                            <span>View Image</span>
                          </button>
                        ) : (
                          <span className="payv-no-screenshot">None</span>
                        )}
                      </td>

                      {/* Verification actions */}
                      <td>
                        {payment.status.toUpperCase() === 'PENDING' ? (
                          <div className="payv-action-buttons">
                            <button
                              type="button"
                              className="payv-btn payv-btn--success"
                              onClick={() => {
                                setResolvingPayment(payment);
                                setActionType('Verify');
                              }}
                            >
                              <CheckCircle2 size={13} />
                              <span>Verify</span>
                            </button>
                            <button
                              type="button"
                              className="payv-btn payv-btn--danger"
                              onClick={() => {
                                setResolvingPayment(payment);
                                setActionType('Reject');
                              }}
                            >
                              <XCircle size={13} />
                              <span>Reject</span>
                            </button>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <StatusBadge
                              status={payment.status.toUpperCase() === 'VERIFIED' ? 'Approved' : 'Rejected'}
                              type={payment.status.toUpperCase() === 'VERIFIED' ? 'success' : 'danger'}
                            />
                            <button
                              type="button"
                              className="payv-btn payv-btn--secondary"
                              style={{
                                padding: '4px 8px',
                                fontSize: '11px',
                                border: '1px solid var(--surface-border)',
                                borderRadius: 'var(--radius-sm)',
                                background: 'transparent',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                color: 'var(--text-secondary)'
                              }}
                              onClick={() => {
                                setResolvingPayment(payment);
                                setActionType(payment.status.toUpperCase() === 'VERIFIED' ? 'Reject' : 'Verify');
                                if (payment.status.toUpperCase() === 'VERIFIED') {
                                  setRejectionReason(payment.rejection_reason || '');
                                }
                              }}
                            >
                              Change Decision
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination controls */}
        {totalPages > 1 && (
          <div className="payv-pagination-row">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={(page) => setCurrentPage(page)}
            />
          </div>
        )}
      </div>

      {/* ── Lightbox / Screenshot Modal ── */}
      {selectedScreenshot && (
        <Modal isOpen={!!selectedScreenshot} onClose={() => setSelectedScreenshot(null)} title="Payment Confirmation Screenshot">
          <div className="payv-lightbox-content">
            <img src={selectedScreenshot} alt="Payment Receipt" className="payv-lightbox-image" />
            <div className="payv-lightbox-footer">
              <a href={selectedScreenshot} target="_blank" rel="noopener noreferrer" className="payv-lightbox-download">
                Open in new tab <ArrowRight size={14} />
              </a>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Resolve / Action Dialog ── */}
      {resolvingPayment && actionType && (
        <Modal
          isOpen={!!resolvingPayment}
          onClose={() => {
            setResolvingPayment(null);
            setRejectionReason('');
            setActionType(null);
          }}
          title={actionType === 'Verify' ? 'Confirm Payment Verification' : 'Reject Payment Submission'}
        >
          <form onSubmit={handleActionSubmit} className="payv-modal-form">
            {actionType === 'Verify' ? (
              <div className="payv-confirm-dialog">
                <Info size={24} className="payv-confirm-icon" />
                <p>
                  Are you sure you want to verify the transaction <strong>{resolvingPayment.transaction_id}</strong> for <strong>৳{resolvingPayment.amount.toFixed(2)}</strong>?
                </p>
                <p className="payv-confirm-sub">
                  This will transition the service application status to <strong>Under Review</strong>, notifying the citizen.
                </p>
              </div>
            ) : (
              <div className="payv-reject-form">
                <label htmlFor="rejection-reason-input" className="payv-modal-label">
                  Rejection Reason (Required)
                </label>
                <textarea
                  id="rejection-reason-input"
                  rows={4}
                  required
                  placeholder="Specify why this transaction ID is invalid. Minimum 10 characters."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="payv-modal-textarea"
                />
                <p className="payv-modal-char-count">
                  {rejectionReason.length}/500 characters (minimum 10)
                </p>
              </div>
            )}

            <div className="payv-modal-footer">
              <button
                type="button"
                className="payv-modal-btn payv-modal-btn--ghost"
                onClick={() => {
                  setResolvingPayment(null);
                  setRejectionReason('');
                  setActionType(null);
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                id="modal-action-submit-btn"
                className={`payv-modal-btn ${actionType === 'Verify' ? 'payv-modal-btn--success' : 'payv-modal-btn--danger'}`}
                disabled={resolveMutation.isPending || (actionType === 'Reject' && rejectionReason.trim().length < 10)}
              >
                {resolveMutation.isPending ? (
                  <RefreshCw size={14} className="pi-spin" />
                ) : actionType === 'Verify' ? (
                  'Verify & Approve'
                ) : (
                  'Confirm Rejection'
                )}
              </button>
            </div>
          </form>
        </Modal>
      )}

      <style>{`
        .payv-root {
          padding: 2rem;
          max-width: 1200px;
          margin: 0 auto;
        }
        .payv-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 2rem;
        }
        .payv-title {
          font-size: 24px;
          font-weight: 800;
          color: var(--clr-text, #e2e8f0);
          margin: 0 0 4px;
        }
        .payv-subtitle {
          font-size: 13px;
          color: var(--clr-text-muted, #8b9ab0);
          margin: 0;
        }
        .payv-refresh-btn {
          width: 36px;
          height: 36px;
          border-radius: 8px;
          border: 1px solid var(--clr-border, rgba(255,255,255,0.08));
          background: var(--clr-surface, rgba(255,255,255,0.04));
          color: var(--clr-text, #e2e8f0);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.2s;
        }
        .payv-refresh-btn:hover {
          background: rgba(255,255,255,0.1);
        }

        /* Metrics */
        .payv-metrics {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          gap: 1.25rem;
          margin-bottom: 2rem;
        }
        .payv-metric-card {
          background: var(--clr-surface, rgba(255,255,255,0.04));
          border: 1px solid var(--clr-border, rgba(255,255,255,0.08));
          border-radius: 12px;
          padding: 1.25rem;
          display: flex;
          align-items: center;
          gap: 1rem;
        }
        .payv-metric-icon {
          width: 44px;
          height: 44px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .payv-metric-icon.pending { background: rgba(234,179,8,0.15); color: #fbbf24; }
        .payv-metric-icon.verified { background: rgba(16,185,129,0.15); color: #34d399; }
        .payv-metric-icon.rejected { background: rgba(239,68,68,0.15); color: #f87171; }
        .payv-metric-label {
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          color: var(--clr-text-muted, #8b9ab0);
          letter-spacing: 0.05em;
        }
        .payv-metric-value {
          font-size: 22px;
          font-weight: 800;
          margin: 4px 0 0;
          color: var(--clr-text, #e2e8f0);
        }

        /* Panel & controls */
        .payv-panel {
          background: var(--clr-surface, rgba(255,255,255,0.04));
          border: 1px solid var(--clr-border, rgba(255,255,255,0.08));
          border-radius: 14px;
          padding: 1.5rem;
        }
        .payv-controls {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 1rem;
          margin-bottom: 1.5rem;
          flex-wrap: wrap;
        }
        .payv-search-wrapper {
          position: relative;
          flex: 1;
          min-width: 280px;
        }
        .payv-search-icon {
          position: absolute;
          left: 12px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--clr-text-muted, #8b9ab0);
        }
        .payv-search-input {
          width: 100%;
          background: var(--clr-input-bg, rgba(0,0,0,0.25));
          border: 1px solid var(--clr-border, rgba(255,255,255,0.08));
          border-radius: 8px;
          padding: 10px 12px 10px 36px;
          font-size: 13px;
          color: var(--clr-text, #e2e8f0);
          outline: none;
          box-sizing: border-box;
        }
        .payv-search-input:focus {
          border-color: #10b981;
        }
        .payv-filters-group {
          display: flex;
          gap: 10px;
        }
        .payv-select {
          background: var(--clr-input-bg, rgba(0,0,0,0.25));
          border: 1px solid var(--clr-border, rgba(255,255,255,0.08));
          border-radius: 8px;
          padding: 9px 12px;
          font-size: 13px;
          color: var(--clr-text, #e2e8f0);
          outline: none;
          cursor: pointer;
        }

        /* Loading & Error States */
        .payv-loading-box {
          display: flex;
          align-items: center;
          gap: 12px;
          justify-content: center;
          padding: 4rem 0;
          color: var(--clr-text-muted, #8b9ab0);
          font-size: 14px;
        }
        .payv-error-box {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 1rem 1.25rem;
          background: rgba(239,68,68,0.1);
          border: 1px solid rgba(239,68,68,0.25);
          border-radius: 10px;
          color: #fca5a5;
          margin-bottom: 1.5rem;
        }
        .payv-error-title { font-weight: 700; margin: 0 0 2px; }
        .payv-error-desc { font-size: 12px; opacity: 0.8; margin: 0; }

        .payv-empty-box {
          text-align: center;
          padding: 4rem 1.5rem;
          border: 1px dashed var(--clr-border, rgba(255,255,255,0.08));
          border-radius: 10px;
        }
        .payv-empty-icon { color: var(--clr-text-muted, #4b5563); margin-bottom: 1rem; }
        .payv-empty-box h3 { margin: 0 0 6px; font-size: 16px; color: var(--clr-text, #e2e8f0); }
        .payv-empty-box p { margin: 0; font-size: 13px; color: var(--clr-text-muted, #8b9ab0); }

        /* Table Design */
        .payv-table-wrapper {
          overflow-x: auto;
        }
        .payv-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
        }
        .payv-table th {
          padding: 12px 16px;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          color: var(--clr-text-muted, #8b9ab0);
          border-bottom: 2px solid var(--clr-border, rgba(255,255,255,0.08));
          letter-spacing: 0.04em;
        }
        .payv-table td {
          padding: 16px;
          border-bottom: 1px solid var(--clr-border, rgba(255,255,255,0.06));
          vertical-align: middle;
        }
        .payv-table tr:hover td {
          background: rgba(255,255,255,0.01);
        }

        .payv-cell-date {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 13px;
          font-weight: 600;
          color: var(--clr-text, #e2e8f0);
        }
        .payv-cell-time {
          font-size: 11px;
          color: var(--clr-text-muted, #6b7280);
          display: block;
          margin-top: 2px;
        }
        .payv-applicant-info, .payv-service-info {
          display: flex;
          flex-direction: column;
        }
        .payv-applicant-name {
          font-size: 14px;
          font-weight: 700;
          color: var(--clr-text, #e2e8f0);
        }
        .payv-applicant-phone {
          font-size: 11px;
          color: var(--clr-text-muted, #8b9ab0);
          margin-top: 2px;
        }
        .payv-service-title {
          font-size: 13px;
          font-weight: 600;
          color: var(--clr-text, #e2e8f0);
        }
        .payv-service-tracking {
          font-size: 11px;
          color: var(--clr-text-muted, #8b9ab0);
          margin-top: 2px;
        }
        .payv-service-tracking code {
          font-family: monospace;
          color: #10b981;
          font-weight: 700;
        }
        .payv-amount-cell {
          font-family: 'JetBrains Mono', monospace;
          font-weight: 700;
          color: #e2e8f0;
          font-size: 14px;
        }
        .payv-method-badge {
          display: inline-block;
          font-size: 10px;
          font-weight: 800;
          padding: 3px 8px;
          border-radius: 4px;
          text-transform: uppercase;
        }
        .payv-method-badge.bkash { background: rgba(231,0,118,0.15); color: #e70076; }
        .payv-method-badge.nagad { background: rgba(255,138,0,0.15); color: #ff8a00; }
        .payv-method-badge.rocket { background: rgba(140,55,165,0.15); color: #8c37a5; }

        .payv-txid-row {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .payv-txid-text {
          font-family: monospace;
          font-size: 13px;
          font-weight: 700;
          letter-spacing: 0.05em;
          color: var(--clr-text, #e2e8f0);
        }
        .payv-copy-btn {
          background: none;
          border: none;
          cursor: pointer;
          color: var(--clr-text-muted, #6b7280);
          padding: 2px;
          display: flex;
          align-items: center;
        }
        .payv-copy-btn:hover { color: #10b981; }
        .copied { color: #10b981 !important; }

        .payv-screenshot-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(100,116,139,0.15);
          border: 1px solid rgba(100,116,139,0.3);
          border-radius: 6px;
          padding: 4px 10px;
          color: #94a3b8;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }
        .payv-screenshot-btn:hover {
          background: rgba(100,116,139,0.25);
          color: #f8fafc;
        }
        .payv-no-screenshot {
          font-size: 11px;
          color: var(--clr-text-muted, #4b5563);
        }

        .payv-action-buttons {
          display: flex;
          gap: 8px;
        }
        .payv-btn {
          display: flex;
          align-items: center;
          gap: 5px;
          padding: 5px 12px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 700;
          border: none;
          cursor: pointer;
          transition: opacity 0.2s;
        }
        .payv-btn--success { background: #10b981; color: #fff; }
        .payv-btn--danger { background: #ef4444; color: #fff; }
        .payv-btn:hover { opacity: 0.9; }

        .payv-pagination-row {
          margin-top: 1.5rem;
          display: flex;
          justify-content: flex-end;
        }

        /* Modal styling overrides/helpers */
        .payv-lightbox-content {
          text-align: center;
        }
        .payv-lightbox-image {
          max-width: 100%;
          max-height: 480px;
          border-radius: 8px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.5);
          object-fit: contain;
        }
        .payv-lightbox-footer {
          margin-top: 1rem;
          display: flex;
          justify-content: flex-end;
        }
        .payv-lightbox-download {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          font-weight: 600;
          color: #10b981;
          text-decoration: none;
        }

        .payv-confirm-dialog {
          text-align: center;
          padding: 1rem 0;
        }
        .payv-confirm-icon { color: #fbbf24; margin-bottom: 12px; }
        .payv-confirm-dialog p { margin: 0 0 8px; font-size: 14px; color: var(--clr-text, #e2e8f0); line-height: 1.5; }
        .payv-confirm-sub { font-size: 12px !important; color: var(--clr-text-muted, #8b9ab0) !important; }

        .payv-reject-form {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .payv-modal-label {
          font-size: 12px;
          font-weight: 700;
          color: var(--clr-text-muted, #8b9ab0);
          text-transform: uppercase;
        }
        .payv-modal-textarea {
          background: rgba(0,0,0,0.25);
          border: 1px solid var(--clr-border, rgba(255,255,255,0.08));
          border-radius: 8px;
          padding: 10px;
          color: var(--clr-text, #e2e8f0);
          font-size: 13px;
          outline: none;
          resize: none;
        }
        .payv-modal-textarea:focus { border-color: #ef4444; }
        .payv-modal-char-count {
          font-size: 11px;
          color: var(--clr-text-muted, #6b7280);
          text-align: right;
          margin: 0;
        }

        .payv-modal-footer {
          margin-top: 1.5rem;
          display: flex;
          justify-content: flex-end;
          gap: 10px;
        }
        .payv-modal-btn {
          padding: 8px 18px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          border: none;
        }
        .payv-modal-btn--ghost {
          background: transparent;
          color: var(--clr-text-muted, #8b9ab0);
          border: 1px solid var(--clr-border, rgba(255,255,255,0.08));
        }
        .payv-modal-btn--success { background: #10b981; color: #fff; }
        .payv-modal-btn--danger { background: #ef4444; color: #fff; }
        .payv-modal-btn:disabled { opacity: 0.5; cursor: not-allowed; }

        .pi-spin { animation: spin 1s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
