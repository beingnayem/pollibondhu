import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FileText, Clock, CheckCircle2, XCircle,
  ChevronRight, RotateCcw, Hash,
  ArrowRight, Filter, Search as SearchIcon,
  ArrowUpDown, User
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { Drawer } from './Drawer';
import { StatusBadge } from './StatusBadge';
import type { StatusType } from './StatusBadge';
import { ApplicationTimeline } from '../shared/ApplicationTimeline';
import { Pagination } from './Pagination';

// ─── Types ────────────────────────────────────────────────────────────────────

interface HistoryEntry {
  id: string;
  old_status: string | null;
  new_status: string;
  comment: string | null;
  changed_by: string;
  changed_at: string;
}

interface Application {
  id: string;
  tracking_id: string | null;
  citizen_id: string;
  citizen: {
    id: string;
    phone: string;
    profile: {
      full_name_en: string;
      full_name_bn: string;
      nid: string | null;
      brn: string | null;
      ward_number?: number;
      village?: string;
    } | null;
  };
  form_id: string;
  current_status: string;
  submitted_values: Record<string, any>;
  schema_snapshot: {
    title_en: string;
    title_bn: string;
    fee_amount: number;
    processing_time: string | null;
    fields: Array<{ name: string; label_en: string; label_bn: string; field_type: string }>;
    document_requirements: Array<{ name_en: string; is_mandatory: boolean }>;
    workflow_steps: Array<{ step_number: number; name_en: string; responsible_role: string }>;
  };
  assigned_officer_id: string | null;
  created_at: string;
  updated_at: string;
  history: HistoryEntry[];
}

function normaliseApplication(application: Application): Application {
  const raw = (application.schema_snapshot ?? {}) as Partial<Application['schema_snapshot']> & {
    fields?: unknown;
    document_requirements?: unknown;
    workflow_steps?: unknown;
  };

  return {
    ...application,
    submitted_values: application.submitted_values ?? {},
    history: Array.isArray(application.history) ? application.history : [],
    schema_snapshot: {
      title_en: raw.title_en || 'Union Service Application',
      title_bn: raw.title_bn || 'ইউনিয়ন সেবা আবেদন',
      fee_amount: Number(raw.fee_amount || 0),
      processing_time: raw.processing_time ?? null,
      fields: Array.isArray(raw.fields)
        ? raw.fields.filter((field): field is Application['schema_snapshot']['fields'][number] =>
            typeof field === 'object' && field !== null && 'name' in field && 'label_en' in field,
          )
        : [],
      document_requirements: Array.isArray(raw.document_requirements)
        ? raw.document_requirements.filter((document): document is Application['schema_snapshot']['document_requirements'][number] =>
            typeof document === 'object' && document !== null && 'name_en' in document,
          )
        : [],
      workflow_steps: Array.isArray(raw.workflow_steps)
        ? raw.workflow_steps.filter((step): step is Application['schema_snapshot']['workflow_steps'][number] =>
            typeof step === 'object' && step !== null && 'step_number' in step,
          )
        : [],
    },
  };
}

// ─── Transition Maps (must mirror backend ALLOWED_TRANSITIONS) ────────────────

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  'Submitted':                   ['Under Review', 'Rejected'],
  'Payment Pending':             ['Payment Verification Pending', 'Rejected'],
  'Payment Verification Pending':['Under Review', 'Payment Rejected'],
  'Payment Rejected':            ['Payment Pending', 'Rejected'],
  'Under Review':                ['Awaiting Signature', 'Approved', 'Rejected'],
  'Awaiting Signature':          ['Approved', 'Rejected'],
  'Approved':                    ['Issued', 'Rejected'],
  'Rejected':                    [],
  'Issued':                      [],
};

const STATUS_COLOR_MAP: Record<string, StatusType> = {
  'Approved': 'success',
  'Issued':   'success',
  'Submitted': 'info',
  'Under Review': 'info',
  'Awaiting Signature': 'info',
  'Payment Pending': 'warning',
  'Payment Verification Pending': 'warning',
  'Payment Rejected': 'danger',
  'Rejected': 'danger',
};

const TRANSITION_DANGER = new Set(['Rejected', 'Payment Rejected']);
const TRANSITION_SUCCESS = new Set(['Approved', 'Issued']);


// ─── Main Component ───────────────────────────────────────────────────────────

export function ApplicationManagement() {
  const queryClient = useQueryClient();
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  
  // Filters, search, pagination and sorting state
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterService, setFilterService] = useState<string>('');
  const [searchText, setSearchText] = useState('');
  const [sortOption, setSortOption] = useState<string>('created_at_desc');
  const [currentPage, setCurrentPage] = useState(1);

  // Transition form state
  const [targetStatus, setTargetStatus] = useState('');
  const [transitionComment, setTransitionComment] = useState('');
  const [showTransitionForm, setShowTransitionForm] = useState(false);

  // Fetch applications
  const { data: applications, isLoading, error } = useQuery<Application[]>({
    queryKey: ['admin-applications'],
    queryFn: async () => (await apiClient.get<Application[]>('/applications')).map(normaliseApplication),
    refetchInterval: 20000,
  });

  const transitionMutation = useMutation({
    mutationFn: ({ appId, newStatus, comment }: { appId: string; newStatus: string; comment: string | null }) =>
      apiClient.patch<Application>(`/applications/${appId}/status`, { new_status: newStatus, comment: comment ?? null }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['admin-applications'] });
      // Update local selected state to reflect transition
      setSelectedApp(normaliseApplication(updated as Application));
      setTargetStatus('');
      setTransitionComment('');
      setShowTransitionForm(false);
    },
  });

  const handleTransition = useCallback(() => {
    if (!selectedApp || !targetStatus) return;
    transitionMutation.mutate({ appId: selectedApp.id, newStatus: targetStatus, comment: transitionComment || null });
  }, [selectedApp, targetStatus, transitionComment, transitionMutation]);

  const openApp = (app: Application) => {
    setSelectedApp(app);
    setTargetStatus('');
    setTransitionComment('');
    setShowTransitionForm(false);
  };

  // Build options lists based on fetched data
  const statusOptions = [...new Set((applications ?? []).map(a => a.current_status))];
  const serviceOptions = [...new Set((applications ?? []).map(a => a.schema_snapshot.title_en))];

  // Search/Filter logic
  const filtered = (applications ?? []).filter(app => {
    const matchStatus = filterStatus ? app.current_status === filterStatus : true;
    const matchService = filterService ? app.schema_snapshot.title_en === filterService : true;
    
    const q = searchText.toLowerCase();
    const matchSearch = !q
      || (app.tracking_id?.toLowerCase().includes(q) ?? false)
      || app.schema_snapshot.title_en.toLowerCase().includes(q)
      || app.id.toLowerCase().includes(q)
      || app.citizen.phone.toLowerCase().includes(q)
      || (app.citizen.profile?.full_name_en?.toLowerCase().includes(q) ?? false)
      || (app.citizen.profile?.full_name_bn?.toLowerCase().includes(q) ?? false)
      || (app.citizen.profile?.nid?.toLowerCase().includes(q) ?? false);

    return matchStatus && matchService && matchSearch;
  });

  // Sort logic
  const sorted = [...filtered].sort((a, b) => {
    switch (sortOption) {
      case 'created_at_asc':
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      case 'created_at_desc':
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      case 'fee_asc':
        return (a.schema_snapshot.fee_amount || 0) - (b.schema_snapshot.fee_amount || 0);
      case 'fee_desc':
        return (b.schema_snapshot.fee_amount || 0) - (a.schema_snapshot.fee_amount || 0);
      case 'citizen_name_asc': {
        const nameA = a.citizen.profile?.full_name_en || '';
        const nameB = b.citizen.profile?.full_name_en || '';
        return nameA.localeCompare(nameB);
      }
      case 'citizen_name_desc': {
        const nameA = a.citizen.profile?.full_name_en || '';
        const nameB = b.citizen.profile?.full_name_en || '';
        return nameB.localeCompare(nameA);
      }
      default:
        return 0;
    }
  });

  // Pagination logic
  const itemsPerPage = 8;
  const totalPages = Math.ceil(sorted.length / itemsPerPage);
  const paginatedApps = sorted.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Filter resets resetting pagination index
  const handleSearchChange = (val: string) => {
    setSearchText(val);
    setCurrentPage(1);
  };
  const handleStatusFilterChange = (val: string) => {
    setFilterStatus(val);
    setCurrentPage(1);
  };
  const handleServiceFilterChange = (val: string) => {
    setFilterService(val);
    setCurrentPage(1);
  };
  const handleSortChange = (val: string) => {
    setSortOption(val);
    setCurrentPage(1);
  };

  const allowedNext = selectedApp ? (ALLOWED_TRANSITIONS[selectedApp.current_status] ?? []) : [];
  const isTerminal = allowedNext.length === 0;

  // Calculations for analytics summary metrics
  const totalCount = applications?.length ?? 0;
  const pendingCount = (applications ?? []).filter(a => 
    ['Submitted', 'Under Review', 'Awaiting Signature'].includes(a.current_status)
  ).length;
  const completedCount = (applications ?? []).filter(a => 
    a.current_status === 'Issued'
  ).length;
  const rejectedCount = (applications ?? []).filter(a => 
    ['Rejected', 'Payment Rejected'].includes(a.current_status)
  ).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      {/* Page header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>Application Management</h2>
          <p style={{ margin: '0.25rem 0 0', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Review, update status, and track citizen service applications.
          </p>
        </div>
        <span style={{ fontSize: '0.8125rem', color: 'var(--text-tertiary)' }}>
          {filtered.length} / {applications?.length ?? 0} applications
        </span>
      </div>

      {/* Analytics Summary Banner */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '1rem',
        marginBottom: '0.5rem'
      }}>
        <div style={{
          padding: '1rem 1.25rem',
          backgroundColor: 'var(--surface)',
          border: '1px solid var(--surface-border)',
          borderRadius: 'var(--radius-lg)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <div style={{
            padding: '0.625rem',
            backgroundColor: 'var(--primary-light)',
            color: 'var(--primary)',
            borderRadius: 'var(--radius-md)',
            display: 'flex'
          }}>
            <FileText size={20} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Total Received</span>
            <h3 style={{ margin: '0.125rem 0 0', fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>{totalCount}</h3>
          </div>
        </div>

        <div style={{
          padding: '1rem 1.25rem',
          backgroundColor: 'var(--surface)',
          border: '1px solid var(--surface-border)',
          borderRadius: 'var(--radius-lg)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <div style={{
            padding: '0.625rem',
            backgroundColor: 'rgba(59,130,246,0.1)',
            color: '#3b82f6',
            borderRadius: 'var(--radius-md)',
            display: 'flex'
          }}>
            <Clock size={20} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Under Review</span>
            <h3 style={{ margin: '0.125rem 0 0', fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>{pendingCount}</h3>
          </div>
        </div>

        <div style={{
          padding: '1rem 1.25rem',
          backgroundColor: 'var(--surface)',
          border: '1px solid var(--surface-border)',
          borderRadius: 'var(--radius-lg)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <div style={{
            padding: '0.625rem',
            backgroundColor: 'var(--success-light)',
            color: 'var(--success)',
            borderRadius: 'var(--radius-md)',
            display: 'flex'
          }}>
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Approved & Issued</span>
            <h3 style={{ margin: '0.125rem 0 0', fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>{completedCount}</h3>
          </div>
        </div>

        <div style={{
          padding: '1rem 1.25rem',
          backgroundColor: 'var(--surface)',
          border: '1px solid var(--surface-border)',
          borderRadius: 'var(--radius-lg)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <div style={{
            padding: '0.625rem',
            backgroundColor: 'var(--danger-light)',
            color: 'var(--danger)',
            borderRadius: 'var(--radius-md)',
            display: 'flex'
          }}>
            <XCircle size={20} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Rejected</span>
            <h3 style={{ margin: '0.125rem 0 0', fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>{rejectedCount}</h3>
          </div>
        </div>
      </div>

      {/* Filter and Sorting bar */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.6fr) repeat(3, minmax(0, 1fr))',
          gap: '0.875rem',
          alignItems: 'end',
        }}
      >
        <div style={{ position: 'relative', minWidth: 0 }}>
          <SearchIcon size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)', pointerEvents: 'none' }} />
          <input
            id="app-search"
            type="text"
            placeholder="Search by tracking ID, service, citizen name or phone…"
            value={searchText}
            onChange={e => handleSearchChange(e.target.value)}
            style={{
              paddingLeft: '2.25rem',
              paddingRight: '0.875rem',
              height: '42px',
              width: '100%',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--surface-border)',
              backgroundColor: 'var(--surface)',
              color: 'var(--text-primary)',
              fontSize: '0.8125rem',
              outline: 'none',
              lineHeight: '1',
              boxSizing: 'border-box'
            }}
          />
        </div>
        
        {/* Service filter */}
        <div style={{ position: 'relative', minWidth: 0 }}>
          <Filter size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)', pointerEvents: 'none' }} />
          <select
            id="app-service-filter"
            value={filterService}
            onChange={e => handleServiceFilterChange(e.target.value)}
            style={{
              paddingLeft: '2.25rem',
              paddingRight: '1.75rem',
              height: '42px',
              width: '100%',
              borderRadius: 'var(--radius-md)', border: '1px solid var(--surface-border)',
              backgroundColor: 'var(--surface)', color: 'var(--text-primary)',
              fontSize: '0.8125rem', cursor: 'pointer', minWidth: 0,
              lineHeight: '1',
              boxSizing: 'border-box'
            }}
          >
            <option value="">All Services</option>
            {serviceOptions.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {/* Status filter */}
        <div style={{ position: 'relative', minWidth: 0 }}>
          <Filter size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)', pointerEvents: 'none' }} />
          <select
            id="app-status-filter"
            value={filterStatus}
            onChange={e => handleStatusFilterChange(e.target.value)}
            style={{
              paddingLeft: '2.25rem',
              paddingRight: '1.75rem',
              height: '42px',
              width: '100%',
              borderRadius: 'var(--radius-md)', border: '1px solid var(--surface-border)',
              backgroundColor: 'var(--surface)', color: 'var(--text-primary)',
              fontSize: '0.8125rem', cursor: 'pointer', minWidth: 0,
              lineHeight: '1',
              boxSizing: 'border-box'
            }}
          >
            <option value="">All Statuses</option>
            {statusOptions.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {/* Sort selection */}
        <div style={{ position: 'relative', minWidth: 0 }}>
          <ArrowUpDown size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)', pointerEvents: 'none' }} />
          <select
            id="app-sort"
            value={sortOption}
            onChange={e => handleSortChange(e.target.value)}
            style={{
              paddingLeft: '2.25rem',
              paddingRight: '1.75rem',
              height: '42px',
              width: '100%',
              borderRadius: 'var(--radius-md)', border: '1px solid var(--surface-border)',
              backgroundColor: 'var(--surface)', color: 'var(--text-primary)',
              fontSize: '0.8125rem', cursor: 'pointer', minWidth: 0,
              lineHeight: '1',
              boxSizing: 'border-box'
            }}
          >
            <option value="created_at_desc">Newest First</option>
            <option value="created_at_asc">Oldest First</option>
            <option value="fee_desc">Fee: High to Low</option>
            <option value="fee_asc">Fee: Low to High</option>
            <option value="citizen_name_asc">Citizen Name: A-Z</option>
            <option value="citizen_name_desc">Citizen Name: Z-A</option>
          </select>
        </div>
      </div>

      {/* Application list */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-tertiary)' }}>Loading applications…</div>
      ) : error ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'hsl(0 72% 51%)' }}>Failed to load applications.</div>
      ) : paginatedApps.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-tertiary)', border: '1px dashed var(--surface-border)', borderRadius: 'var(--radius-lg)' }}>
          <FileText size={40} style={{ opacity: 0.3, marginBottom: '0.75rem' }} />
          <p style={{ margin: 0 }}>No applications found matching search criteria.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
          {paginatedApps.map(app => (
            <div
              key={app.id}
              id={`app-row-${app.id}`}
              onClick={() => openApp(app)}
              className="card"
              style={{
                padding: '1rem 1.25rem', cursor: 'pointer', display: 'flex',
                justifyContent: 'space-between', alignItems: 'center', gap: '1rem',
                border: selectedApp?.id === app.id ? '1px solid var(--primary)' : '1px solid var(--surface-border)',
                backgroundColor: selectedApp?.id === app.id ? 'var(--primary-light)' : 'var(--surface)',
                transition: 'all var(--transition-fast)'
              }}
            >
              <div style={{ display: 'flex', gap: '0.875rem', alignItems: 'center', minWidth: 0 }}>
                <div style={{ padding: '0.625rem', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', borderRadius: 'var(--radius-md)', flexShrink: 0 }}>
                  <FileText size={18} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <h4 style={{ fontSize: '0.9375rem', fontWeight: 700, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {app.schema_snapshot.title_en}
                  </h4>
                  
                  {/* Citizen details display */}
                  <p style={{ margin: '0.125rem 0 0', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    Citizen: <strong>{app.citizen?.profile?.full_name_en || 'Unknown Citizen'}</strong> ({app.citizen?.phone})
                  </p>

                  <div style={{ display: 'flex', gap: '0.625rem', alignItems: 'center', marginTop: '0.375rem', flexWrap: 'wrap' }}>
                    {app.tracking_id && (
                      <span style={{ fontFamily: 'monospace', fontSize: '0.6875rem', fontWeight: 700, color: 'var(--primary)', backgroundColor: 'var(--primary-light)', padding: '0.1rem 0.4rem', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', gap: '2px' }}>
                        <Hash size={9} />{app.tracking_id}
                      </span>
                    )}
                    <span style={{ fontSize: '0.6875rem', color: 'var(--text-tertiary)' }}>
                      {new Date(app.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </span>
                    <span style={{ fontSize: '0.6875rem', color: 'var(--text-tertiary)' }}>
                      {app.history.length} step{app.history.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', flexShrink: 0 }}>
                <StatusBadge status={app.current_status} type={STATUS_COLOR_MAP[app.current_status] ?? 'neutral'} />
                <ChevronRight size={16} style={{ color: 'var(--text-tertiary)' }} />
              </div>
            </div>
          ))}

          {/* Pagination Controls */}
          <Pagination 
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={sorted.length}
            itemsPerPage={itemsPerPage}
          />
        </div>
      )}

      {/* Detail Drawer */}
      <Drawer
        isOpen={!!selectedApp}
        onClose={() => setSelectedApp(null)}
        title="Application Detail & Status Control"
        width="500px"
      >
        {selectedApp && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

            {/* Tracking ID header */}
            <div style={{
              padding: '1rem', borderRadius: 'var(--radius-lg)',
              background: 'linear-gradient(135deg, var(--primary-light), transparent)',
              border: '1px solid var(--primary)',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center'
            }}>
              <div>
                <span style={{ fontSize: '0.625rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                  Tracking ID
                </span>
                <p style={{ margin: '0.125rem 0 0', fontWeight: 800, fontSize: '0.9375rem', fontFamily: 'monospace', color: 'var(--primary)', letterSpacing: '0.06em' }}>
                  {selectedApp.tracking_id ?? selectedApp.id.substring(0, 12).toUpperCase()}
                </p>
              </div>
              <StatusBadge status={selectedApp.current_status} type={STATUS_COLOR_MAP[selectedApp.current_status] ?? 'neutral'} />
            </div>

            {/* Citizen Applicant Details Card */}
            <div className="card" style={{ padding: '0.875rem', border: '1px solid var(--surface-border)', backgroundColor: 'var(--surface)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <h5 style={{ fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)', margin: 0, letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <User size={13} style={{ color: 'var(--primary)' }} />
                Citizen Applicant / আবেদনকারী নাগরিক
              </h5>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 3fr', gap: '0.5rem', fontSize: '0.8125rem' }}>
                <div><strong>Full Name (EN):</strong></div>
                <div>{selectedApp.citizen.profile?.full_name_en || '—'}</div>
                
                <div><strong>Full Name (BN):</strong></div>
                <div>{selectedApp.citizen.profile?.full_name_bn || '—'}</div>

                <div><strong>Phone Number:</strong></div>
                <div>{selectedApp.citizen.phone}</div>

                {selectedApp.citizen.profile?.nid && (
                  <>
                    <div><strong>National ID:</strong></div>
                    <div style={{ fontFamily: 'monospace' }}>{selectedApp.citizen.profile.nid}</div>
                  </>
                )}

                {selectedApp.citizen.profile?.brn && (
                  <>
                    <div><strong>Birth Reg No:</strong></div>
                    <div style={{ fontFamily: 'monospace' }}>{selectedApp.citizen.profile.brn}</div>
                  </>
                )}
              </div>
            </div>

            {/* Service meta */}
            <div className="card" style={{ padding: '0.875rem', backgroundColor: 'var(--background)', border: '1px solid var(--surface-border)' }}>
              <h4 style={{ fontSize: '0.9375rem', fontWeight: 700, margin: '0 0 0.625rem' }}>
                {selectedApp.schema_snapshot.title_en}
                <span style={{ fontSize: '0.8125rem', fontWeight: 400, color: 'var(--text-tertiary)', marginLeft: '0.5rem' }}>
                  / {selectedApp.schema_snapshot.title_bn}
                </span>
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.375rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                <div><strong>Fee:</strong> {selectedApp.schema_snapshot.fee_amount > 0 ? `${selectedApp.schema_snapshot.fee_amount} BDT` : 'Free'}</div>
                <div><strong>Processing:</strong> {selectedApp.schema_snapshot.processing_time ?? 'Instant'}</div>
                <div><strong>Submitted:</strong> {new Date(selectedApp.created_at).toLocaleDateString('en-GB')}</div>
                <div><strong>Documents required:</strong> {selectedApp.schema_snapshot.document_requirements.length}</div>
              </div>
            </div>

            {/* Submitted values */}
            <div>
              <h5 style={{ fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)', margin: '0 0 0.625rem', letterSpacing: '0.06em' }}>
                Submitted Values
              </h5>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {selectedApp.schema_snapshot.fields.map(field => (
                  <div key={field.name} style={{ display: 'grid', gridTemplateColumns: '2fr 3fr', gap: '0.5rem', fontSize: '0.8125rem', alignItems: 'start' }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{field.label_en}:</span>
                    <span style={{ wordBreak: 'break-all' }}>
                      {selectedApp.submitted_values[field.name] !== undefined
                        ? String(selectedApp.submitted_values[field.name])
                        : <em style={{ color: 'var(--text-tertiary)' }}>—</em>}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Status transition panel */}
            <div style={{ borderRadius: 'var(--radius-lg)', border: '1px solid var(--surface-border)', overflow: 'hidden' }}>
              <div style={{
                padding: '0.75rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                backgroundColor: 'var(--surface)',
                borderBottom: (showTransitionForm || (!isTerminal && !showTransitionForm)) ? '1px solid var(--surface-border)' : 'none'
              }}>
                <div>
                  <h5 style={{ fontSize: '0.8125rem', fontWeight: 700, margin: 0 }}>Change Status</h5>
                  <p style={{ margin: '0.125rem 0 0', fontSize: '0.6875rem', color: 'var(--text-tertiary)' }}>
                    {isTerminal ? 'Terminal state — no further transitions.' : `${allowedNext.length} action${allowedNext.length !== 1 ? 's' : ''} available`}
                  </p>
                </div>
                {!isTerminal && (
                  <button
                    id="btn-toggle-transition"
                    onClick={() => setShowTransitionForm(v => !v)}
                    style={{
                      padding: '0.375rem 0.875rem', borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--primary)', backgroundColor: 'transparent',
                      color: 'var(--primary)', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer'
                    }}
                  >
                    {showTransitionForm ? 'Cancel' : 'Update Status'}
                  </button>
                )}
              </div>

              {/* Quick action buttons */}
              {!showTransitionForm && !isTerminal && (
                <div style={{ padding: '0.875rem 1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap', backgroundColor: 'var(--background)' }}>
                  {allowedNext.map(next => {
                    const isDanger = TRANSITION_DANGER.has(next);
                    const isSuccess = TRANSITION_SUCCESS.has(next);
                    return (
                      <button
                        key={next}
                        id={`btn-quick-${next.replace(/\s+/g, '-').toLowerCase()}`}
                        onClick={() => { setTargetStatus(next); setShowTransitionForm(true); }}
                        style={{
                          display: 'flex', alignItems: 'center', gap: '0.375rem',
                          padding: '0.375rem 0.75rem', borderRadius: 'var(--radius-md)',
                          fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer',
                          border: `1px solid ${isDanger ? 'hsl(0 72% 51%)' : isSuccess ? 'var(--primary)' : 'var(--surface-border)'}`,
                          backgroundColor: isDanger ? 'hsl(0 72% 51% / 0.08)' : isSuccess ? 'var(--primary-light)' : 'var(--surface)',
                          color: isDanger ? 'hsl(0 72% 51%)' : isSuccess ? 'var(--primary)' : 'var(--text-secondary)',
                        }}
                      >
                        {isDanger ? <XCircle size={13} /> : isSuccess ? <CheckCircle2 size={13} /> : <Clock size={13} />}
                        {next}
                        <ArrowRight size={11} />
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Transition form */}
              {showTransitionForm && (
                <div style={{ padding: '1rem', backgroundColor: 'var(--background)', display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.375rem' }}>
                      New Status <span style={{ color: 'hsl(0 72% 51%)' }}>*</span>
                    </label>
                    <select
                      id="select-new-status"
                      value={targetStatus}
                      onChange={e => setTargetStatus(e.target.value)}
                      style={{
                        width: '100%', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--surface-border)', backgroundColor: 'var(--surface)',
                        color: 'var(--text-primary)', fontSize: '0.8125rem'
                      }}
                    >
                      <option value="">Select target status…</option>
                      {allowedNext.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.375rem' }}>
                      Comment <span style={{ fontWeight: 400, color: 'var(--text-tertiary)' }}>(optional — visible to citizen)</span>
                    </label>
                    <textarea
                      id="input-transition-comment"
                      value={transitionComment}
                      onChange={e => setTransitionComment(e.target.value)}
                      placeholder="Explain the reason for this status change…"
                      rows={3}
                      style={{
                        width: '100%', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--surface-border)', backgroundColor: 'var(--surface)',
                        color: 'var(--text-primary)', fontSize: '0.8125rem', resize: 'vertical',
                        fontFamily: 'inherit', boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  {transitionMutation.isError && (
                    <div style={{ padding: '0.625rem', backgroundColor: 'hsl(0 72% 51% / 0.1)', border: '1px solid hsl(0 72% 51%)', borderRadius: 'var(--radius-md)', fontSize: '0.75rem', color: 'hsl(0 72% 51%)' }}>
                      {(transitionMutation.error as any)?.message ?? 'Transition failed. Please try again.'}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '0.625rem', justifyContent: 'flex-end' }}>
                    <button
                      id="btn-cancel-transition"
                      onClick={() => { setShowTransitionForm(false); setTargetStatus(''); setTransitionComment(''); }}
                      style={{
                        padding: '0.5rem 1rem', borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--surface-border)', backgroundColor: 'transparent',
                        color: 'var(--text-secondary)', fontSize: '0.8125rem', cursor: 'pointer'
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      id="btn-confirm-transition"
                      onClick={handleTransition}
                      disabled={!targetStatus || transitionMutation.isPending}
                      style={{
                        padding: '0.5rem 1.25rem', borderRadius: 'var(--radius-md)', border: 'none',
                        backgroundColor: TRANSITION_DANGER.has(targetStatus) ? 'hsl(0 72% 51%)' : 'var(--primary)',
                        color: 'white', fontSize: '0.8125rem', fontWeight: 700, cursor: 'pointer',
                        opacity: (!targetStatus || transitionMutation.isPending) ? 0.6 : 1,
                        display: 'flex', alignItems: 'center', gap: '0.375rem'
                      }}
                    >
                      {transitionMutation.isPending
                        ? <><RotateCcw size={14} /> Processing…</>
                        : <><CheckCircle2 size={14} /> Confirm Transition</>}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* History Timeline — shared component, admin variant */}
            <ApplicationTimeline
              history={selectedApp.history}
              variant="admin"
              showHeading
            />

          </div>
        )}
      </Drawer>
    </div>
  );
}
