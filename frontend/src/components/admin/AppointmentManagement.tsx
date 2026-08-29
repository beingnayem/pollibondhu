import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import {
  CalendarDays,
  Clock,
  User,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ClipboardList,
  Settings2,
  ChevronRight,
  Loader2,
  Edit3,
  Save,
  X
} from 'lucide-react';

/* ─── Types ─────────────────────────────────────────────────────────── */

interface OfficerSummary {
  id: string;
  phone: string;
  full_name_en: string;
  full_name_bn: string;
  has_availability: boolean;
}

interface AvailabilityRow {
  id: string;
  day_of_week: number;
  day_label: string;
  start_time: string;
  end_time: string;
  slot_duration_minutes: number;
  is_active: boolean;
}

interface Appointment {
  id: string;
  appointment_date: string;
  time_slot_start: string;
  time_slot_end: string;
  topic: string;
  citizen_notes: string | null;
  officer_notes: string | null;
  status: string;
  created_at: string;
  officer: { id: string; full_name_en: string; full_name_bn: string; phone: string } | null;
  citizen: { id: string; full_name_en: string; full_name_bn: string; phone: string } | null;
}

/* ─── Helpers ────────────────────────────────────────────────────────── */

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  PENDING:   { label: 'Pending',   color: 'var(--warning)',  bg: 'var(--warning-light)' },
  CONFIRMED: { label: 'Confirmed', color: 'var(--primary)',  bg: 'var(--primary-light)' },
  CANCELLED: { label: 'Cancelled', color: 'var(--danger)',   bg: '#fee2e2' },
  COMPLETED: { label: 'Completed', color: 'var(--success)',  bg: 'var(--success-light)' },
  NO_SHOW:   { label: 'No Show',   color: '#6b7280',         bg: '#f3f4f6' },
};

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const BLANK_AVAILABILITY: Omit<AvailabilityRow, 'id' | 'day_label'>[] = DAY_NAMES.map((_, i) => ({
  day_of_week: i,
  start_time: '09:00',
  end_time: '17:00',
  slot_duration_minutes: 30,
  is_active: i < 5, // Mon–Fri active by default
}));

function fmt(t: string) {
  // "09:00:00" → "09:00"
  return t.slice(0, 5);
}

/* ─── Subcomponents ──────────────────────────────────────────────────── */

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, color: 'var(--text-secondary)', bg: '#f3f4f6' };
  return (
    <span style={{
      fontSize: '0.75rem', fontWeight: 700, padding: '0.2rem 0.6rem',
      borderRadius: 'var(--radius-sm)', color: cfg.color, backgroundColor: cfg.bg,
    }}>
      {cfg.label}
    </span>
  );
}

function NotesModal({ appointment, onClose }: { appointment: Appointment; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState(appointment.officer_notes ?? '');

  const saveNotesMutation = useMutation({
    mutationFn: (n: string) => apiClient.patch(`/appointments/${appointment.id}/notes`, { officer_notes: n }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['officer-queue'] });
      onClose();
    }
  });

  return (
    <div className="viewport-modal-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="glass viewport-modal-panel" style={{ width: '100%', maxWidth: 540, padding: '2rem', borderRadius: 'var(--radius-xl)', border: '1px solid var(--surface-border)', boxShadow: 'var(--shadow-xl)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h4 style={{ margin: 0, fontWeight: 700 }}>Consultation Notes</h4>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}><X size={20} /></button>
        </div>
        <div style={{ marginBottom: '1rem', padding: '0.75rem 1rem', background: 'var(--surface-light)', borderRadius: 'var(--radius-md)' }}>
          <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>Topic</div>
          <div style={{ fontWeight: 600 }}>{appointment.topic}</div>
        </div>
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          className="form-control"
          rows={5}
          placeholder="Add consultation notes, recommendations, follow-up actions..."
          style={{ width: '100%', resize: 'vertical' }}
        />
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button
            className="btn btn-primary"
            onClick={() => saveNotesMutation.mutate(notes)}
            disabled={saveNotesMutation.isPending}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            {saveNotesMutation.isPending ? <Loader2 size={16} className="spin" /> : <Save size={16} />}
            Save Notes
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Main Component ─────────────────────────────────────────────────── */

export function AppointmentManagement() {
  const queryClient = useQueryClient();
  const [activeView, setActiveView] = useState<'queue' | 'availability'>('queue');
  const [statusFilter, setStatusFilter] = useState('');
  const [notesTarget, setNotesTarget] = useState<Appointment | null>(null);

  // For availability editor
  const [selectedOfficer, setSelectedOfficer] = useState<OfficerSummary | null>(null);
  const [editingSchedule, setEditingSchedule] = useState<typeof BLANK_AVAILABILITY>(JSON.parse(JSON.stringify(BLANK_AVAILABILITY)));

  /* ── Queries ── */

  const { data: queue = [], isLoading: queueLoading } = useQuery<Appointment[]>({
    queryKey: ['officer-queue', statusFilter],
    queryFn: () => apiClient.get('/appointments/officer-queue', { params: { status: statusFilter || undefined } }),
    enabled: activeView === 'queue',
  });

  const { data: officers = [], isLoading: officersLoading } = useQuery<OfficerSummary[]>({
    queryKey: ['officers-list'],
    queryFn: () => apiClient.get('/appointments/officers'),
    enabled: activeView === 'availability',
  });

  const { data: officerAvailability = [], refetch: refetchAvailability } = useQuery<AvailabilityRow[]>({
    queryKey: ['officer-availability', selectedOfficer?.id],
    queryFn: () => apiClient.get(`/appointments/officers/${selectedOfficer!.id}/availability`),
    enabled: !!selectedOfficer,
    onSuccess: (rows: AvailabilityRow[]) => {
      if (rows.length === 0) {
        setEditingSchedule(JSON.parse(JSON.stringify(BLANK_AVAILABILITY)));
        return;
      }
      // Merge fetched rows into blank template
      const schedule = JSON.parse(JSON.stringify(BLANK_AVAILABILITY));
      rows.forEach(row => {
        schedule[row.day_of_week] = {
          day_of_week: row.day_of_week,
          start_time: fmt(row.start_time),
          end_time: fmt(row.end_time),
          slot_duration_minutes: row.slot_duration_minutes,
          is_active: row.is_active,
        };
      });
      setEditingSchedule(schedule);
    }
  } as any);

  /* ── Mutations ── */

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiClient.patch(`/appointments/${id}/status`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['officer-queue'] }),
  });

  const availabilityMutation = useMutation({
    mutationFn: ({ officerId, schedule }: { officerId: string; schedule: typeof BLANK_AVAILABILITY }) =>
      apiClient.put(`/appointments/officers/${officerId}/availability`, schedule),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['officer-availability'] });
      queryClient.invalidateQueries({ queryKey: ['officers-list'] });
      refetchAvailability();
    }
  });

  /* ── Stats ── */
  const pending = queue.filter(a => a.status === 'PENDING').length;
  const today = queue.filter(a => a.appointment_date === new Date().toISOString().slice(0, 10)).length;
  const completed = queue.filter(a => a.status === 'COMPLETED').length;

  const handleScheduleField = (dayIdx: number, field: string, value: any) => {
    setEditingSchedule(prev => {
      const next = [...prev];
      next[dayIdx] = { ...next[dayIdx], [field]: value };
      return next;
    });
  };

  const handleSaveSchedule = () => {
    if (!selectedOfficer) return;
    availabilityMutation.mutate({ officerId: selectedOfficer.id, schedule: editingSchedule });
  };

  return (
    <div className="container" style={{ padding: '2rem 0', animation: 'fadeIn 0.25s ease' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <CalendarDays size={32} style={{ color: 'var(--primary)' }} />
            Appointment Management
          </h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            Manage officer schedules, confirm bookings, and record consultation notes.
          </p>
        </div>
        {/* View toggle */}
        <div style={{ display: 'flex', gap: '0.5rem', background: 'var(--surface-light)', padding: '0.25rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--surface-border)' }}>
          <button
            onClick={() => setActiveView('queue')}
            className={activeView === 'queue' ? 'btn btn-primary' : 'btn btn-ghost'}
            style={{ padding: '0.5rem 1rem', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <ClipboardList size={16} /> Booking Queue
          </button>
          <button
            onClick={() => setActiveView('availability')}
            className={activeView === 'availability' ? 'btn btn-primary' : 'btn btn-ghost'}
            style={{ padding: '0.5rem 1rem', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <Settings2 size={16} /> Availability
          </button>
        </div>
      </div>

      {/* ══════════════ QUEUE VIEW ══════════════ */}
      {activeView === 'queue' && (
        <>
          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
            {[
              { label: 'Pending', value: pending, color: 'var(--warning)' },
              { label: "Today's", value: today, color: 'var(--primary)' },
              { label: 'Completed', value: completed, color: 'var(--success)' },
              { label: 'Total', value: queue.length, color: 'var(--text-secondary)' },
            ].map(s => (
              <div key={s.label} className="glass" style={{ padding: '1.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--surface-border)' }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)' }}>{s.label} Appointments</span>
                <h3 style={{ fontSize: '2rem', fontWeight: 800, margin: '0.5rem 0 0', color: s.color }}>{s.value}</h3>
              </div>
            ))}
          </div>

          {/* Filter bar */}
          <div className="glass" style={{ padding: '1rem 1.25rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--surface-border)', display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>Status:</span>
            {['', 'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'].map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={statusFilter === s ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ padding: '0.35rem 0.85rem', fontSize: '0.8125rem' }}
              >
                {s === '' ? 'All' : STATUS_CONFIG[s]?.label ?? s}
              </button>
            ))}
          </div>

          {/* Table */}
          <div className="glass" style={{ borderRadius: 'var(--radius-lg)', border: '1px solid var(--surface-border)', overflow: 'hidden' }}>
            <table className="table" style={{ margin: 0, width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--surface-light)', borderBottom: '1px solid var(--surface-border)' }}>
                  <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 700 }}>Citizen</th>
                  <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 700 }}>Officer</th>
                  <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 700 }}>Date & Time</th>
                  <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 700 }}>Topic</th>
                  <th style={{ padding: '1rem', textAlign: 'center', fontWeight: 700 }}>Status</th>
                  <th style={{ padding: '1rem', textAlign: 'center', fontWeight: 700 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {queueLoading ? (
                  <tr><td colSpan={6} style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading appointments...</td></tr>
                ) : queue.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>No appointments found.</td></tr>
                ) : (
                  queue.map(appt => (
                    <tr key={appt.id} style={{ borderBottom: '1px solid var(--surface-border)' }}>
                      <td style={{ padding: '1rem' }}>
                        <div style={{ fontWeight: 600 }}>{appt.citizen?.full_name_en ?? '—'}</div>
                        <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>{appt.citizen?.phone}</div>
                      </td>
                      <td style={{ padding: '1rem' }}>
                        <div style={{ fontWeight: 600 }}>{appt.officer?.full_name_en ?? '—'}</div>
                        <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>{appt.officer?.phone}</div>
                      </td>
                      <td style={{ padding: '1rem' }}>
                        <div style={{ fontWeight: 600 }}>{appt.appointment_date}</div>
                        <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                          {fmt(appt.time_slot_start)} – {fmt(appt.time_slot_end)}
                        </div>
                      </td>
                      <td style={{ padding: '1rem', maxWidth: '180px' }}>
                        <div style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{appt.topic}</div>
                        {appt.citizen_notes && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>{appt.citizen_notes}</div>
                        )}
                      </td>
                      <td style={{ padding: '1rem', textAlign: 'center' }}><StatusBadge status={appt.status} /></td>
                      <td style={{ padding: '1rem', textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                          {appt.status === 'PENDING' && (
                            <button
                              className="btn btn-primary"
                              style={{ padding: '0.3rem 0.7rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                              onClick={() => statusMutation.mutate({ id: appt.id, status: 'CONFIRMED' })}
                              title="Confirm appointment"
                            >
                              <CheckCircle size={13} /> Confirm
                            </button>
                          )}
                          {appt.status === 'CONFIRMED' && (
                            <button
                              className="btn btn-secondary"
                              style={{ padding: '0.3rem 0.7rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                              onClick={() => statusMutation.mutate({ id: appt.id, status: 'COMPLETED' })}
                              title="Mark as completed"
                            >
                              <CheckCircle size={13} /> Complete
                            </button>
                          )}
                          {appt.status === 'CONFIRMED' && (
                            <button
                              className="btn btn-ghost"
                              style={{ padding: '0.3rem 0.7rem', fontSize: '0.75rem', color: 'var(--warning)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                              onClick={() => statusMutation.mutate({ id: appt.id, status: 'NO_SHOW' })}
                              title="Mark as no-show"
                            >
                              <AlertTriangle size={13} /> No Show
                            </button>
                          )}
                          {['PENDING', 'CONFIRMED'].includes(appt.status) && (
                            <button
                              className="btn btn-ghost"
                              style={{ padding: '0.3rem 0.7rem', fontSize: '0.75rem', color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                              onClick={() => statusMutation.mutate({ id: appt.id, status: 'CANCELLED' })}
                              title="Cancel appointment"
                            >
                              <XCircle size={13} /> Cancel
                            </button>
                          )}
                          <button
                            className="btn btn-ghost"
                            style={{ padding: '0.3rem 0.7rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                            onClick={() => setNotesTarget(appt)}
                            title="Add/edit consultation notes"
                          >
                            <Edit3 size={13} /> Notes
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ══════════════ AVAILABILITY VIEW ══════════════ */}
      {activeView === 'availability' && (
        <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '2rem', alignItems: 'start' }}>
          {/* Officer list sidebar */}
          <div className="glass" style={{ borderRadius: 'var(--radius-lg)', border: '1px solid var(--surface-border)', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--surface-border)', fontWeight: 700 }}>
              Agriculture Officers
            </div>
            {officersLoading ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading...</div>
            ) : officers.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                No Agriculture Officers found. Create one in User Management.
              </div>
            ) : (
              officers.map(off => (
                <button
                  key={off.id}
                  onClick={() => setSelectedOfficer(off)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.75rem',
                    width: '100%', padding: '1rem 1.25rem', border: 'none',
                    borderBottom: '1px solid var(--surface-border)',
                    cursor: 'pointer', textAlign: 'left',
                    background: selectedOfficer?.id === off.id ? 'var(--primary-light)' : 'transparent',
                    color: selectedOfficer?.id === off.id ? 'var(--primary)' : 'var(--text-primary)',
                    transition: 'background 0.15s ease'
                  }}
                >
                  <div style={{
                    width: 36, height: 36, borderRadius: '50%',
                    background: 'var(--primary)', color: '#fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 700, fontSize: '0.875rem', flexShrink: 0
                  }}>
                    {off.full_name_en.charAt(0)}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {off.full_name_en}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      {off.has_availability ? '✓ Schedule set' : 'No schedule'}
                    </div>
                  </div>
                  <ChevronRight size={16} style={{ marginLeft: 'auto', flexShrink: 0 }} />
                </button>
              ))
            )}
          </div>

          {/* Schedule editor */}
          {selectedOfficer ? (
            <div className="glass" style={{ borderRadius: 'var(--radius-lg)', border: '1px solid var(--surface-border)', overflow: 'hidden' }}>
              <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--surface-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1.125rem' }}>{selectedOfficer.full_name_en}</div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>Weekly availability schedule</div>
                </div>
                <button
                  className="btn btn-primary"
                  onClick={handleSaveSchedule}
                  disabled={availabilityMutation.isPending}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  {availabilityMutation.isPending ? <Loader2 size={16} className="spin" /> : <Save size={16} />}
                  Save Schedule
                </button>
              </div>

              {/* Slot duration global setting */}
              <div style={{ padding: '1.25rem 1.5rem', background: 'var(--surface-light)', borderBottom: '1px solid var(--surface-border)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <Clock size={16} style={{ color: 'var(--primary)' }} />
                <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>Default slot duration:</span>
                <select
                  value={editingSchedule[0].slot_duration_minutes}
                  onChange={e => {
                    const dur = parseInt(e.target.value);
                    setEditingSchedule(prev => prev.map(d => ({ ...d, slot_duration_minutes: dur })));
                  }}
                  className="form-control"
                  style={{ width: 'auto', minWidth: 120 }}
                >
                  <option value={15}>15 minutes</option>
                  <option value={20}>20 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
              </div>

              {/* Day rows */}
              {editingSchedule.map((day, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '160px 1fr',
                    alignItems: 'center',
                    padding: '1rem 1.5rem',
                    borderBottom: '1px solid var(--surface-border)',
                    opacity: day.is_active ? 1 : 0.45,
                    transition: 'opacity 0.2s'
                  }}
                >
                  {/* Day toggle */}
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', fontWeight: 700 }}>
                    <input
                      type="checkbox"
                      checked={day.is_active}
                      onChange={e => handleScheduleField(idx, 'is_active', e.target.checked)}
                      style={{ width: 18, height: 18, cursor: 'pointer' }}
                    />
                    {DAY_NAMES[idx]}
                  </label>

                  {/* Time pickers */}
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>Start</span>
                      <input
                        type="time"
                        value={day.start_time}
                        onChange={e => handleScheduleField(idx, 'start_time', e.target.value)}
                        disabled={!day.is_active}
                        className="form-control"
                        style={{ width: 130 }}
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>End</span>
                      <input
                        type="time"
                        value={day.end_time}
                        onChange={e => handleScheduleField(idx, 'end_time', e.target.value)}
                        disabled={!day.is_active}
                        className="form-control"
                        style={{ width: 130 }}
                      />
                    </div>
                    {day.is_active && (
                      <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                        {(() => {
                          const [sh, sm] = day.start_time.split(':').map(Number);
                          const [eh, em] = day.end_time.split(':').map(Number);
                          const totalMins = (eh * 60 + em) - (sh * 60 + sm);
                          const slotCount = totalMins > 0 ? Math.floor(totalMins / day.slot_duration_minutes) : 0;
                          return `${slotCount} slots/day`;
                        })()}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {availabilityMutation.isSuccess && (
                <div style={{ padding: '1rem 1.5rem', background: 'var(--success-light)', color: 'var(--success)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircle size={16} /> Schedule saved successfully.
                </div>
              )}
            </div>
          ) : (
            <div className="glass" style={{ borderRadius: 'var(--radius-lg)', border: '1px solid var(--surface-border)', padding: '4rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <User size={48} style={{ opacity: 0.3, marginBottom: '1rem' }} />
              <p>Select an Agriculture Officer to configure their weekly schedule.</p>
            </div>
          )}
        </div>
      )}

      {/* Notes modal */}
      {notesTarget && <NotesModal appointment={notesTarget} onClose={() => setNotesTarget(null)} />}
    </div>
  );
}
