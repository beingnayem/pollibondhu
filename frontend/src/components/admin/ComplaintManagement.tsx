import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { PageLayout } from '../layout/PageLayout';
import { Drawer } from './Drawer';
import { StatusBadge } from './StatusBadge';
import type { StatusType } from './StatusBadge';
import { 
  ShieldAlert, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Search, 
  Filter, 
  ChevronLeft, 
  ChevronRight, 
  RefreshCw, 
  UserPlus, 
  Calendar,
  AlertTriangle,
  FolderOpen,
  Info
} from 'lucide-react';

/* ─── Interfaces ────────────────────────────────────────────────────────── */

interface ComplaintTimelineItem {
  id: string;
  status: string;
  notes: string | null;
  actor: {
    id: string;
    phone: string;
    profile: {
      full_name_en: string;
    } | null;
  } | null;
  created_at: string;
}

interface Complaint {
  id: string;
  citizen_id: string | null;
  citizen: {
    id: string;
    phone: string;
    profile: {
      full_name_en: string;
      full_name_bn: string;
    } | null;
  } | null;
  title: string;
  description: string;
  category: string;
  location: string | null;
  ward_number: number;
  media_url: string | null;
  is_anonymous: boolean;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'SUBMITTED' | 'UNDER_REVIEW' | 'ASSIGNED' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' | 'REJECTED';
  assigned_officer_id: string | null;
  assigned_officer?: {
    id: string;
    phone: string;
    profile: {
      full_name_en: string;
    } | null;
  } | null;
  created_at: string;
  updated_at: string;
}

interface ComplaintListResponse {
  items: Complaint[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

const PRIORITY_COLOR_MAP: Record<string, 'info' | 'warning' | 'danger'> = {
  'Low': 'info',
  'LOW': 'info',
  'Medium': 'warning',
  'MEDIUM': 'warning',
  'High': 'danger',
  'HIGH': 'danger',
  'Critical': 'danger',
  'CRITICAL': 'danger',
};

const STATUS_COLOR_MAP: Record<string, StatusType> = {
  'SUBMITTED': 'info',
  'UNDER_REVIEW': 'info',
  'ASSIGNED': 'info',
  'IN_PROGRESS': 'warning',
  'RESOLVED': 'success',
  'CLOSED': 'success',
  'REJECTED': 'danger',
};

const VALID_TRANSITIONS: Record<string, string[]> = {
  "SUBMITTED": ["UNDER_REVIEW", "ASSIGNED", "REJECTED"],
  "UNDER_REVIEW": ["ASSIGNED", "IN_PROGRESS", "REJECTED"],
  "ASSIGNED": ["IN_PROGRESS", "RESOLVED", "REJECTED"],
  "IN_PROGRESS": ["RESOLVED", "REJECTED"],
  "RESOLVED": ["CLOSED"],
  "CLOSED": [],
  "REJECTED": [],
};

/* ─── Component ──────────────────────────────────────────────────────────── */

export function ComplaintManagement() {
  const queryClient = useQueryClient();
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);

  // Filters state
  const [searchVal, setSearchVal] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [wardFilter, setWardFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Status transitions state
  const [targetStatus, setTargetStatus] = useState('');
  const [transitionComment, setTransitionComment] = useState('');
  const [showStatusForm, setShowStatusForm] = useState(false);

  // Assignment state
  const [targetOfficerId, setTargetOfficerId] = useState('');
  const [showAssignForm, setShowAssignForm] = useState(false);

  // Fetch staff list for assignment dropdown
  const { data: staffData } = useQuery<any>({
    queryKey: ['admin-staff-list'],
    queryFn: () => apiClient.get('/admin/users?limit=100'),
  });

  const staffList = (staffData?.items ?? []).filter((u: any) => u.role !== 'Citizen');

  // Fetch complaints list
  const { data: complaintsData, isLoading, isError, refetch } = useQuery<ComplaintListResponse>({
    queryKey: ['admin-complaints', currentPage, statusFilter, priorityFilter, wardFilter, searchVal],
    queryFn: () => {
      const params = new URLSearchParams();
      params.append('page', String(currentPage));
      params.append('limit', String(itemsPerPage));
      if (statusFilter) params.append('status', statusFilter);
      if (priorityFilter) params.append('priority', priorityFilter);
      if (wardFilter) params.append('ward_number', wardFilter);
      if (searchVal) params.append('search', searchVal);

      return apiClient.get<ComplaintListResponse>(`/complaints?${params.toString()}`);
    },
    refetchInterval: 15000,
  });

  // Fetch timeline logs for selected complaint
  const { data: timeline = [], isLoading: timelineLoading } = useQuery<ComplaintTimelineItem[]>({
    queryKey: ['complaint-timeline', selectedComplaint?.id],
    queryFn: () => apiClient.get<ComplaintTimelineItem[]>(`/complaints/${selectedComplaint?.id}/timeline`),
    enabled: !!selectedComplaint?.id,
  });

  // Status transition mutation
  const transitionMutation = useMutation({
    mutationFn: ({ status, notes }: { status: string; notes: string }) =>
      apiClient.post(`/complaints/${selectedComplaint?.id}/status`, { status, notes }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['admin-complaints'] });
      queryClient.invalidateQueries({ queryKey: ['complaint-timeline'] });
      setSelectedComplaint(updated as Complaint);
      setTargetStatus('');
      setTransitionComment('');
      setShowStatusForm(false);
    },
    onError: (err: any) => {
      alert(err.message || 'Failed to update status.');
    }
  });

  // Assignment mutation
  const assignMutation = useMutation({
    mutationFn: (officerId: string | null) =>
      apiClient.post(`/complaints/${selectedComplaint?.id}/assign`, { officer_id: officerId }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['admin-complaints'] });
      queryClient.invalidateQueries({ queryKey: ['complaint-timeline'] });
      setSelectedComplaint(updated as Complaint);
      setTargetOfficerId('');
      setShowAssignForm(false);
    },
    onError: (err: any) => {
      alert(err.message || 'Failed to assign officer.');
    }
  });

  const handleStatusSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetStatus) return;
    transitionMutation.mutate({ status: targetStatus, notes: transitionComment.trim() || 'Status updated by administrator.' });
  };

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    assignMutation.mutate(targetOfficerId || null);
  };

  // Metrics calculations
  const totalReceived = complaintsData?.total ?? 0;
  const inProgressCount = complaintsData?.items.filter(c => ['IN_PROGRESS', 'ASSIGNED'].includes(c.status)).length ?? 0;
  const resolvedCount = complaintsData?.items.filter(c => ['RESOLVED', 'CLOSED'].includes(c.status)).length ?? 0;
  const rejectedCount = complaintsData?.items.filter(c => c.status === 'REJECTED').length ?? 0;

  return (
    <PageLayout
      title="Complaint Management"
      breadcrumbs={[{ label: 'Complaints Queue', path: '/admin/complaints' }]}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

        {/* Metric Summary Banner */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '1rem',
        }}>
          <div className="card" style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem', backgroundColor: 'var(--surface)' }}>
            <div style={{ padding: '0.625rem', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', borderRadius: 'var(--radius-md)', display: 'flex' }}>
              <FolderOpen size={20} />
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Total Grievances</span>
              <h3 style={{ margin: '0.125rem 0 0', fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>{totalReceived}</h3>
            </div>
          </div>

          <div className="card" style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem', backgroundColor: 'var(--surface)' }}>
            <div style={{ padding: '0.625rem', backgroundColor: 'rgba(234,179,8,0.1)', color: '#eab308', borderRadius: 'var(--radius-md)', display: 'flex' }}>
              <Clock size={20} />
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Active Cases</span>
              <h3 style={{ margin: '0.125rem 0 0', fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>{inProgressCount}</h3>
            </div>
          </div>

          <div className="card" style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem', backgroundColor: 'var(--surface)' }}>
            <div style={{ padding: '0.625rem', backgroundColor: 'var(--success-light)', color: 'var(--success)', borderRadius: 'var(--radius-md)', display: 'flex' }}>
              <CheckCircle2 size={20} />
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Resolved Cases</span>
              <h3 style={{ margin: '0.125rem 0 0', fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>{resolvedCount}</h3>
            </div>
          </div>

          <div className="card" style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem', backgroundColor: 'var(--surface)' }}>
            <div style={{ padding: '0.625rem', backgroundColor: 'var(--danger-light)', color: 'var(--danger)', borderRadius: 'var(--radius-md)', display: 'flex' }}>
              <XCircle size={20} />
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Rejected</span>
              <h3 style={{ margin: '0.125rem 0 0', fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>{rejectedCount}</h3>
            </div>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="card" style={{ padding: '1rem', backgroundColor: 'var(--surface)', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 200px' }}>
            <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)', pointerEvents: 'none' }} />
            <input
              type="text"
              placeholder="Search complaints by title or keywords..."
              value={searchVal}
              onChange={e => { setSearchVal(e.target.value); setCurrentPage(1); }}
              style={{
                paddingLeft: '2.25rem', paddingRight: '0.875rem', height: '38px', width: '100%',
                borderRadius: 'var(--radius-md)', border: '1px solid var(--surface-border)',
                backgroundColor: 'var(--background)', color: 'var(--text-primary)',
                fontSize: '0.8125rem', outline: 'none', boxSizing: 'border-box'
              }}
            />
          </div>

          <div style={{ position: 'relative' }}>
            <Filter size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)', pointerEvents: 'none' }} />
            <select
              value={statusFilter}
              onChange={e => { setStatusFilter(e.target.value); setCurrentPage(1); }}
              style={{
                paddingLeft: '2.25rem', paddingRight: '1.75rem', height: '38px',
                borderRadius: 'var(--radius-md)', border: '1px solid var(--surface-border)',
                backgroundColor: 'var(--background)', color: 'var(--text-primary)',
                fontSize: '0.8125rem', outline: 'none', cursor: 'pointer'
              }}
            >
              <option value="">All Statuses</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          <div>
            <select
              value={priorityFilter}
              onChange={e => { setPriorityFilter(e.target.value); setCurrentPage(1); }}
              style={{
                paddingLeft: '0.875rem', paddingRight: '1.75rem', height: '38px',
                borderRadius: 'var(--radius-md)', border: '1px solid var(--surface-border)',
                backgroundColor: 'var(--background)', color: 'var(--text-primary)',
                fontSize: '0.8125rem', outline: 'none', cursor: 'pointer'
              }}
            >
              <option value="">All Priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>

          <div>
            <select
              value={wardFilter}
              onChange={e => { setWardFilter(e.target.value); setCurrentPage(1); }}
              style={{
                paddingLeft: '0.875rem', paddingRight: '1.75rem', height: '38px',
                borderRadius: 'var(--radius-md)', border: '1px solid var(--surface-border)',
                backgroundColor: 'var(--background)', color: 'var(--text-primary)',
                fontSize: '0.8125rem', outline: 'none', cursor: 'pointer'
              }}
            >
              <option value="">All Wards</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(w => (
                <option key={w} value={String(w)}>Ward {w}</option>
              ))}
            </select>
          </div>

          <button 
            className="btn btn-ghost" 
            onClick={() => refetch()}
            style={{ padding: '0.5rem', minWidth: 'auto', display: 'flex', gap: '0.25rem', color: 'var(--text-secondary)' }}
          >
            <RefreshCw size={15} />
          </button>
        </div>

        {/* Complaints Table Grid */}
        {isLoading && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
            <RefreshCw size={30} className="pi-spin" style={{ color: 'var(--primary)' }} />
          </div>
        )}

        {isError && (
          <div style={{ color: 'var(--danger)', padding: '2rem', textAlign: 'center' }}>
            <AlertTriangle size={34} style={{ margin: '0 auto 0.5rem' }} />
            <p>Failed to load complaints from backend.</p>
          </div>
        )}

        {!isLoading && !isError && complaintsData && (
          <div className="card" style={{ backgroundColor: 'var(--surface)', overflow: 'hidden' }}>
            {complaintsData.items.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem' }}>
                <FolderOpen size={40} style={{ color: 'var(--text-tertiary)', marginBottom: '0.75rem' }} />
                <h4 style={{ margin: 0, color: 'var(--text-secondary)' }}>No complaints found</h4>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.8125rem', color: 'var(--text-tertiary)' }}>No tickets match the filtered status criteria.</p>
              </div>
            ) : (
              <>
                <div style={{ overflowX: 'auto' }}>
                  <table className="payv-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--surface-border)' }}>
                        <th style={{ textAlign: 'left', padding: '1rem' }}>Created</th>
                        <th style={{ textAlign: 'left', padding: '1rem' }}>Citizen</th>
                        <th style={{ textAlign: 'left', padding: '1rem' }}>Category</th>
                        <th style={{ textAlign: 'left', padding: '1rem' }}>Complaint Title</th>
                        <th style={{ textAlign: 'left', padding: '1rem' }}>Priority</th>
                        <th style={{ textAlign: 'left', padding: '1rem' }}>Status</th>
                        <th style={{ textAlign: 'left', padding: '1rem' }}>Assignee</th>
                      </tr>
                    </thead>
                    <tbody>
                      {complaintsData.items.map(complaint => {
                        const citizenName = complaint.is_anonymous 
                          ? 'Anonymous Citizen' 
                          : (complaint.citizen?.profile?.full_name_en || 'Citizen User');
                        const assigneeName = complaint.assigned_officer?.profile?.full_name_en || 'Unassigned';

                        return (
                          <tr 
                            key={complaint.id} 
                            onClick={() => setSelectedComplaint(complaint)}
                            style={{ borderBottom: '1px solid var(--surface-border)', cursor: 'pointer' }}
                            onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--background)'}
                            onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                          >
                            <td style={{ padding: '1rem', fontSize: '0.8125rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--text-secondary)' }}>
                                <Calendar size={13} />
                                {new Date(complaint.created_at).toLocaleDateString()}
                              </div>
                            </td>
                            <td style={{ padding: '1rem', fontSize: '0.8125rem', fontWeight: 600 }}>{citizenName}</td>
                            <td style={{ padding: '1rem', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>{complaint.category}</td>
                            <td style={{ padding: '1rem', fontSize: '0.8125rem', fontWeight: 600 }}>
                              <div>{complaint.title}</div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontFamily: 'monospace' }}>Ward {complaint.ward_number} — {complaint.location || 'N/A'}</div>
                            </td>
                            <td style={{ padding: '1rem' }}>
                              <StatusBadge status={complaint.priority} type={PRIORITY_COLOR_MAP[complaint.priority]} />
                            </td>
                            <td style={{ padding: '1rem' }}>
                              <StatusBadge status={complaint.status} type={STATUS_COLOR_MAP[complaint.status]} />
                            </td>
                            <td style={{ padding: '1rem', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>{assigneeName}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {complaintsData.pages > 1 && (
                  <div style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--surface-border)' }}>
                    <button
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      className="btn btn-secondary"
                      style={{ padding: '0.375rem 0.75rem', minWidth: 'auto' }}
                    >
                      <ChevronLeft size={16} /> Prev
                    </button>
                    <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>Page {currentPage} of {complaintsData.pages}</span>
                    <button
                      disabled={currentPage === complaintsData.pages}
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, complaintsData.pages))}
                      className="btn btn-secondary"
                      style={{ padding: '0.375rem 0.75rem', minWidth: 'auto' }}
                    >
                      Next <ChevronRight size={16} />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Complaint Detail Drawer */}
      <Drawer
        isOpen={!!selectedComplaint}
        onClose={() => {
          setSelectedComplaint(null);
          setShowStatusForm(false);
          setShowAssignForm(false);
        }}
        title="Grievance Details & Action Log"
        width="460px"
      >
        {selectedComplaint && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {/* Header Status Card */}
            <div style={{ padding: '1rem', backgroundColor: 'var(--background)', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-lg)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Grievance Priority</span>
                <div style={{ marginTop: '0.25rem' }}>
                  <StatusBadge status={selectedComplaint.priority} type={PRIORITY_COLOR_MAP[selectedComplaint.priority]} />
                </div>
              </div>
              <StatusBadge status={selectedComplaint.status} type={STATUS_COLOR_MAP[selectedComplaint.status]} />
            </div>

            {/* Complaint Text */}
            <div className="card" style={{ padding: '1rem', backgroundColor: 'var(--surface)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>{selectedComplaint.title}</h4>
              <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                {selectedComplaint.description}
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--text-tertiary)', borderTop: '1px solid var(--surface-border)', paddingTop: '0.5rem', marginTop: '0.25rem' }}>
                <div><strong>Category:</strong> {selectedComplaint.category}</div>
                <div><strong>Ward Number:</strong> {selectedComplaint.ward_number}</div>
                <div><strong>Location:</strong> {selectedComplaint.location || 'N/A'}</div>
                <div><strong>Anonymous:</strong> {selectedComplaint.is_anonymous ? 'Yes' : 'No'}</div>
              </div>
              {selectedComplaint.media_url && (
                <div style={{ marginTop: '0.5rem' }}>
                  <a href={selectedComplaint.media_url} target="_blank" rel="noreferrer" className="btn btn-secondary" style={{ fontSize: '0.75rem', padding: '4px 8px', minWidth: 'auto' }}>
                    View Attached File/Image
                  </a>
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {VALID_TRANSITIONS[selectedComplaint.status]?.length > 0 && (
                <button 
                  className="btn btn-primary" 
                  onClick={() => { setShowStatusForm(true); setShowAssignForm(false); }}
                  style={{ flex: 1, padding: '0.5rem' }}
                >
                  Update Status
                </button>
              )}
              <button 
                className="btn btn-secondary" 
                onClick={() => { setShowAssignForm(true); setShowStatusForm(false); }}
                style={{ flex: 1, padding: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}
              >
                <UserPlus size={14} /> Assign Officer
              </button>
            </div>

            {/* Change Status Form */}
            {showStatusForm && (
              <form onSubmit={handleStatusSubmit} className="card" style={{ padding: '1rem', backgroundColor: 'var(--background)', border: '1px solid var(--primary)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <h4 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 700 }}>Update Status</h4>
                <div>
                  <label htmlFor="target-status" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Select New Status</label>
                  <select 
                    id="target-status"
                    value={targetStatus}
                    onChange={e => setTargetStatus(e.target.value)}
                    style={{ width: '100%', padding: '0.5rem', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }}
                    required
                  >
                    <option value="">-- Select Status --</option>
                    {(VALID_TRANSITIONS[selectedComplaint.status] ?? []).map(st => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="transition-comment" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Notes / Explanation</label>
                  <textarea
                    id="transition-comment"
                    value={transitionComment}
                    onChange={e => setTransitionComment(e.target.value)}
                    placeholder="Enter status transition notes..."
                    style={{ width: '100%', padding: '0.5rem', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-sm)', minHeight: '3rem', backgroundColor: 'var(--surface)', color: 'var(--text-primary)', fontSize: '0.8125rem' }}
                    required
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                  <button type="button" onClick={() => setShowStatusForm(false)} className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', minWidth: 'auto' }}>Cancel</button>
                  <button type="submit" disabled={transitionMutation.isPending} className="btn btn-primary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', minWidth: 'auto' }}>Submit</button>
                </div>
              </form>
            )}

            {/* Assign Officer Form */}
            {showAssignForm && (
              <form onSubmit={handleAssignSubmit} className="card" style={{ padding: '1rem', backgroundColor: 'var(--background)', border: '1px solid var(--primary)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <h4 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 700 }}>Assign Officer</h4>
                <div>
                  <label htmlFor="officer-select" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Choose Staff Member</label>
                  <select 
                    id="officer-select"
                    value={targetOfficerId}
                    onChange={e => setTargetOfficerId(e.target.value)}
                    style={{ width: '100%', padding: '0.5rem', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }}
                  >
                    <option value="">-- Unassign / Choose Officer --</option>
                    {staffList.map((st: any) => (
                      <option key={st.id} value={st.id}>
                        {st.profile?.full_name_en || st.phone} ({st.role})
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                  <button type="button" onClick={() => setShowAssignForm(false)} className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', minWidth: 'auto' }}>Cancel</button>
                  <button type="submit" disabled={assignMutation.isPending} className="btn btn-primary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', minWidth: 'auto' }}>Assign</button>
                </div>
              </form>
            )}

            {/* Timeline Logs Section */}
            <div>
              <h4 style={{ fontSize: '0.8125rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)', marginBottom: '0.75rem', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.375rem' }}>
                Timeline / Audit Trail
              </h4>
              {timelineLoading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '1rem' }}>
                  <RefreshCw className="pi-spin" size={18} />
                </div>
              ) : timeline.length === 0 ? (
                <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--text-tertiary)' }}>No logs registered yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {timeline.map((item, idx) => {
                    const actorName = item.actor?.profile?.full_name_en || item.actor?.phone || 'System';
                    return (
                      <div 
                        key={item.id} 
                        style={{ 
                          padding: '0.5rem 0.75rem', 
                          backgroundColor: 'var(--surface)', 
                          borderLeft: '2px solid var(--primary)', 
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.8125rem',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.125rem'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                          <strong>{item.status}</strong>
                          <span style={{ fontSize: '0.6875rem', color: 'var(--text-tertiary)' }}>
                            {new Date(item.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        {item.notes && <p style={{ margin: '0.25rem 0 0', color: 'var(--text-secondary)' }}>{item.notes}</p>}
                        <div style={{ fontSize: '0.6875rem', color: 'var(--text-tertiary)', textAlign: 'right', marginTop: '0.25rem' }}>
                          Updated by: {actorName}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </PageLayout>
  );
}
