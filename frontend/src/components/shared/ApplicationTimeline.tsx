/**
 * ApplicationTimeline — Reusable status history timeline component.
 *
 * Renders an immutable audit trail of application status transitions.
 * Supports two visual variants:
 *   - "citizen"  : compact, friendly, coloured text — no actor detail
 *   - "admin"    : full detail with actor ID, from-status breadcrumb, comment bubble
 *
 * Props:
 *   history     — ordered list of history entries (chronological, oldest first)
 *   variant     — "citizen" | "admin"  (defaults to "citizen")
 *   emptyText   — optional override for the empty-state message
 *   showHeading — when true, renders the section heading inside the component
 */

import { Calendar, User, MessageSquare, CheckCircle2, XCircle, Clock, AlertCircle } from 'lucide-react';
import { StatusBadge } from '../admin/StatusBadge';
import type { StatusType } from '../admin/StatusBadge';

// ─── Public Types ─────────────────────────────────────────────────────────────

export interface TimelineEntry {
  id: string;
  old_status: string | null;
  new_status: string;
  comment: string | null;
  changed_by: string;
  changed_at: string;
}

export type TimelineVariant = 'citizen' | 'admin';

export interface ApplicationTimelineProps {
  history: TimelineEntry[];
  variant?: TimelineVariant;
  emptyText?: string;
  /** When true, renders the section heading inside the component */
  showHeading?: boolean;
}

// ─── Status → visual mapping ──────────────────────────────────────────────────

const STATUS_COLOR_MAP: Record<string, StatusType> = {
  'Approved':                    'success',
  'Issued':                      'success',
  'Submitted':                   'info',
  'Under Review':                'info',
  'Awaiting Signature':          'info',
  'Payment Pending':             'warning',
  'Payment Verification Pending':'warning',
  'Payment Rejected':            'danger',
  'Rejected':                    'danger',
};

function getDotColor(statusType: StatusType): string {
  switch (statusType) {
    case 'success': return 'var(--primary)';
    case 'danger':  return 'hsl(0 72% 51%)';
    case 'warning': return 'hsl(38 92% 50%)';
    case 'info':    return 'hsl(217 91% 60%)';
    default:        return 'var(--text-tertiary)';
  }
}

function StatusIcon({ status, size = 13 }: { status: string; size?: number }) {
  const t = STATUS_COLOR_MAP[status] ?? 'neutral';
  if (t === 'success') return <CheckCircle2 size={size} />;
  if (t === 'danger')  return <XCircle size={size} />;
  if (t === 'warning') return <AlertCircle size={size} />;
  return <Clock size={size} />;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function ApplicationTimeline({
  history,
  variant = 'citizen',
  emptyText = 'No status history yet.',
  showHeading = false,
}: ApplicationTimelineProps) {
  if (!history || history.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-tertiary)', fontSize: '0.8125rem' }}>
        <Clock size={28} style={{ opacity: 0.3, display: 'block', margin: '0 auto 0.5rem' }} />
        {emptyText}
      </div>
    );
  }

  const isAdmin = variant === 'admin';

  return (
    <div>
      {showHeading && (
        <h5 style={{
          fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase',
          letterSpacing: '0.06em', color: 'var(--text-tertiary)',
          margin: '0 0 1rem', borderBottom: '1px solid var(--surface-border)',
          paddingBottom: '0.5rem',
        }}>
          Status History ({history.length} {history.length === 1 ? 'entry' : 'entries'})
        </h5>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', paddingLeft: '0.25rem' }}>
        {history.map((entry, idx) => {
          const isLast = idx === history.length - 1;
          const statusType = STATUS_COLOR_MAP[entry.new_status] ?? 'neutral';
          const dotColor = getDotColor(statusType);

          return (
            <div
              key={entry.id}
              data-testid={`timeline-entry-${idx}`}
              style={{ display: 'flex', gap: '0.875rem', position: 'relative' }}
            >
              {/* Connector line */}
              {!isLast && (
                <div style={{
                  position: 'absolute',
                  left: '6px',
                  top: isAdmin ? '18px' : '16px',
                  bottom: 0,
                  width: '2px',
                  backgroundColor: 'var(--surface-border)',
                }} />
              )}

              {/* Status dot */}
              <div
                aria-hidden="true"
                style={{
                  width: '14px', height: '14px', borderRadius: '50%', flexShrink: 0,
                  marginTop: isAdmin ? '4px' : '3px',
                  backgroundColor: dotColor,
                  border: '3px solid var(--surface)',
                  boxShadow: '0 0 0 2px var(--surface-border)',
                  transition: 'background-color var(--transition-fast)',
                }}
              />

              {/* Entry body */}
              <div style={{ paddingBottom: isLast ? '0.25rem' : '1.25rem', flex: 1, minWidth: 0 }}>

                {isAdmin ? (
                  /* ── Admin: badge + from-status + meta row ── */
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <StatusBadge status={entry.new_status} type={statusType} />
                      {entry.old_status && (
                        <span style={{ fontSize: '0.6875rem', color: 'var(--text-tertiary)' }}>
                          from <em>{entry.old_status}</em>
                        </span>
                      )}
                    </div>
                    <div style={{
                      display: 'flex', gap: '0.75rem', marginTop: '0.25rem',
                      fontSize: '0.6875rem', color: 'var(--text-tertiary)', flexWrap: 'wrap',
                    }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Calendar size={10} />
                        {new Date(entry.changed_at).toLocaleString('en-GB', {
                          day: '2-digit', month: 'short', year: 'numeric',
                          hour: '2-digit', minute: '2-digit',
                        })}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <User size={10} />
                        {entry.changed_by.substring(0, 8).toUpperCase()}
                      </span>
                    </div>
                  </>
                ) : (
                  /* ── Citizen: coloured icon + status name + date inline ── */
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span style={{
                      display: 'flex', alignItems: 'center', gap: '0.3rem',
                      fontWeight: 700, fontSize: '0.8125rem', color: dotColor,
                    }}>
                      <StatusIcon status={entry.new_status} size={13} />
                      {entry.new_status}
                    </span>
                    <span style={{ fontSize: '0.6875rem', color: 'var(--text-tertiary)' }}>
                      {new Date(entry.changed_at).toLocaleString('en-GB', {
                        day: '2-digit', month: 'short', year: 'numeric',
                        hour: '2-digit', minute: '2-digit',
                      })}
                    </span>
                  </div>
                )}

                {/* Comment bubble — both variants */}
                {entry.comment && (
                  <div style={{
                    marginTop: '0.375rem', padding: '0.4375rem 0.625rem',
                    backgroundColor: 'var(--background)',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--surface-border)',
                    fontSize: '0.75rem', color: 'var(--text-secondary)',
                    display: 'flex', gap: '0.375rem', alignItems: 'flex-start',
                  }}>
                    <MessageSquare size={12} style={{ marginTop: '2px', flexShrink: 0, color: 'var(--text-tertiary)' }} />
                    <span>{entry.comment}</span>
                  </div>
                )}

              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
