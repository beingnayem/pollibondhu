import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  FileText, 
  ArrowRight, 
  Search, 
  Trash2, 
  Edit3, 
  CheckCircle, 
  Clock, 
  AlertCircle, 
  Download, 
  Printer, 
  PlusCircle,
  FileMinus
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { StatusBadge } from '../admin/StatusBadge';
import { Drawer } from '../admin/Drawer';
import { ApplicationTimeline } from '../shared/ApplicationTimeline';
import { useAuth } from '../auth/AuthContext';
import { ServiceFormRenderer } from './ServiceFormRenderer';
import { PaymentInstructions } from './PaymentInstructions';

interface ApplicationItem {
  id: string;
  tracking_id: string | null;
  form_id: string;
  current_status: string;
  submitted_values: Record<string, any>;
  schema_snapshot: {
    title_en: string;
    title_bn: string;
    fee_amount: number;
    processing_time: string | null;
    fields: Array<{ name: string; label_en: string; label_bn: string }>;
  };
  created_at: string;
  updated_at: string;
  certificate?: {
    id: string;
    application_id: string;
    certificate_number: string;
    verification_token: string;
    issued_at: string;
    pdf_url: string | null;
    qr_code_url: string | null;
    is_active: boolean;
  } | null;
  history: Array<{
    id: string;
    old_status: string | null;
    new_status: string;
    comment: string | null;
    changed_by: string;
    changed_at: string;
  }>;
}

interface DraftItem {
  id: string;
  userId: string;
  serviceId: string;
  serviceTitleEn: string;
  serviceTitleBn: string;
  feeAmount: string;
  processingTime: string | null;
  formValues: Record<string, any>;
  updatedAt: string;
  serviceSchema: any;
}

export function MyApplications() {
  const { user } = useAuth();
  const [selectedApp, setSelectedApp] = useState<ApplicationItem | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'draft' | 'submitted' | 'processing' | 'approved' | 'rejected' | 'completed'>('all');
  const [searchVal, setSearchVal] = useState('');
  const [localDrafts, setLocalDrafts] = useState<DraftItem[]>([]);
  const [activeDraft, setActiveDraft] = useState<DraftItem | null>(null);

  // Fetch citizen's applications
  const { data: dbApplications, isLoading, error, refetch } = useQuery<ApplicationItem[]>({
    queryKey: ['my-applications'],
    queryFn: () => apiClient.get<ApplicationItem[]>('/applications/my'),
    refetchInterval: 15000,
    enabled: !!user
  });

  const handleDownload = async (applicationId: string, trackingId: string) => {
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`/api/v1/certificates/download/${applicationId}`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      });
      if (!response.ok) {
        throw new Error('Failed to download certificate.');
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Certificate_${trackingId || applicationId}.html`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err.message || 'An error occurred while downloading the certificate.');
    }
  };

  // Load drafts from localStorage scoped to user
  useEffect(() => {
    if (user) {
      const draftsKey = `pb_drafts_${user.id}`;
      const existingDraftsJson = localStorage.getItem(draftsKey);
      if (existingDraftsJson) {
        try {
          setLocalDrafts(JSON.parse(existingDraftsJson));
        } catch (e) {
          setLocalDrafts([]);
        }
      } else {
        setLocalDrafts([]);
      }
    }
  }, [user, activeDraft]);

  const handleDeleteDraft = (draftId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) return;
    if (window.confirm('Are you sure you want to delete this draft application? / আপনি কি এই খসড়াটি মুছে ফেলতে চান?')) {
      const draftsKey = `pb_drafts_${user.id}`;
      const updated = localDrafts.filter(d => d.id !== draftId);
      localStorage.setItem(draftsKey, JSON.stringify(updated));
      setLocalDrafts(updated);
    }
  };

  const handleSaveDraft = (values: Record<string, any>) => {
    if (!user || !activeDraft) return;
    const draftsKey = `pb_drafts_${user.id}`;
    const updatedDrafts = localDrafts.map(d => {
      if (d.id === activeDraft.id) {
        return {
          ...d,
          formValues: values,
          updatedAt: new Date().toISOString()
        };
      }
      return d;
    });
    localStorage.setItem(draftsKey, JSON.stringify(updatedDrafts));
    setLocalDrafts(updatedDrafts);
  };

  const getCategory = (status: string): string => {
    const s = status.toLowerCase();
    if (s === 'submitted' || s === 'payment pending' || s === 'payment verification pending' || s === 'payment rejected') {
      return 'submitted';
    }
    if (s === 'under review' || s === 'awaiting signature') {
      return 'processing';
    }
    if (s === 'approved') {
      return 'approved';
    }
    if (s === 'rejected') {
      return 'rejected';
    }
    if (s === 'issued') {
      return 'completed';
    }
    return 'other';
  };

  const getStatusType = (status: string) => {
    switch (status) {
      case 'Approved':
      case 'Issued':
        return 'success';
      case 'Submitted':
      case 'Under Review':
      case 'Awaiting Signature':
        return 'info';
      case 'Payment Pending':
      case 'Payment Verification Pending':
        return 'warning';
      case 'Payment Rejected':
      case 'Rejected':
        return 'danger';
      default:
        return 'neutral';
    }
  };

  const dbApps = dbApplications || [];

  // Filter lists based on tab & search
  const filteredDbApps = dbApps.filter(app => {
    const title = `${app.schema_snapshot?.title_en} ${app.schema_snapshot?.title_bn}`.toLowerCase();
    const trackingId = (app.tracking_id || '').toLowerCase();
    const matchesSearch = title.includes(searchVal.toLowerCase()) || trackingId.includes(searchVal.toLowerCase());
    
    if (activeTab === 'all') return matchesSearch;
    return matchesSearch && getCategory(app.current_status) === activeTab;
  });

  const filteredDrafts = localDrafts.filter(d => {
    const title = `${d.serviceTitleEn} ${d.serviceTitleBn}`.toLowerCase();
    const matchesSearch = title.includes(searchVal.toLowerCase());
    return matchesSearch && (activeTab === 'all' || activeTab === 'draft');
  });

  // Calculate statistics counts
  const totalSubmissions = dbApps.length;
  const activeAppsCount = dbApps.filter(app => {
    const cat = getCategory(app.current_status);
    return cat === 'submitted' || cat === 'processing';
  }).length;
  const completedCount = dbApps.filter(app => getCategory(app.current_status) === 'completed').length;
  const draftsCount = localDrafts.length;

  if (activeDraft) {
    return (
      <div style={{ maxWidth: '960px', marginInline: 'auto', paddingBlock: '2rem' }}>
        <div style={{ marginBottom: '1.5rem' }}>
          <button 
            onClick={() => setActiveDraft(null)}
            className="btn btn-ghost"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', paddingLeft: 0 }}
          >
            <PlusCircle style={{ transform: 'rotate(45deg)' }} size={18} />
            <span>Cancel & Return / খসড়া বন্ধ করুন</span>
          </button>
        </div>
        <ServiceFormRenderer 
          service={activeDraft.serviceSchema}
          initialValues={activeDraft.formValues}
          onBack={() => setActiveDraft(null)}
          onSaveDraft={handleSaveDraft}
          onSuccess={() => {
            if (user) {
              const draftsKey = `pb_drafts_${user.id}`;
              const updated = localDrafts.filter(d => d.id !== activeDraft.id);
              localStorage.setItem(draftsKey, JSON.stringify(updated));
              setLocalDrafts(updated);
            }
            setActiveDraft(null);
            refetch();
          }}
        />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1100px', marginInline: 'auto', paddingBlock: '2.5rem' }}>
      
      {/* Welcome & Dashboard header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.5rem', marginBottom: '2.5rem' }}>
        <div>
          <h2 style={{ fontSize: '2.25rem', fontWeight: 800, margin: 0, fontFamily: 'var(--font-heading)' }}>
            Citizen Service Dashboard / নাগরিক সেবা ড্যাশবোর্ড
          </h2>
          <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', margin: '0.5rem 0 0' }}>
            Manage drafts, track progress, review approvals, and download Parishad-signed certificates.
          </p>
        </div>
      </div>

      {/* Premium Statistics Overview */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '1.5rem',
        marginBottom: '3rem'
      }}>
        <div className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'center', border: '1px solid var(--surface-border)', padding: '1.5rem', backgroundColor: 'var(--surface)', transition: 'all 0.3s ease' }}>
          <div style={{ padding: '0.75rem', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', borderRadius: 'var(--radius-md)' }}>
            <FileText size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: 700 }}>Total Submissions</span>
            <p style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>{totalSubmissions}</p>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'center', border: '1px solid var(--surface-border)', padding: '1.5rem', backgroundColor: 'var(--surface)', transition: 'all 0.3s ease' }}>
          <div style={{ padding: '0.75rem', backgroundColor: 'rgba(59, 130, 246, 0.1)', color: 'var(--info)', borderRadius: 'var(--radius-md)' }}>
            <Clock size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: 700 }}>Active / Processing</span>
            <p style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>{activeAppsCount}</p>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'center', border: '1px solid var(--surface-border)', padding: '1.5rem', backgroundColor: 'var(--surface)', transition: 'all 0.3s ease' }}>
          <div style={{ padding: '0.75rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)', borderRadius: 'var(--radius-md)' }}>
            <CheckCircle size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: 700 }}>Completed Services</span>
            <p style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>{completedCount}</p>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'center', border: '1px solid var(--surface-border)', padding: '1.5rem', backgroundColor: 'var(--surface)', transition: 'all 0.3s ease' }}>
          <div style={{ padding: '0.75rem', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', borderRadius: 'var(--radius-md)' }}>
            <Edit3 size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: 700 }}>Unsubmitted Drafts</span>
            <p style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>{draftsCount}</p>
          </div>
        </div>
      </div>

      {/* Main interactive panel */}
      <div className="card" style={{ padding: '2rem', border: '1px solid var(--surface-border)', backgroundColor: 'var(--surface)' }}>
        
        {/* Search, Filter controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1.25rem' }}>
          <div style={{ display: 'flex', overflowX: 'auto', gap: '0.5rem', paddingBottom: '0.25rem', maxWidth: '100%' }}>
            {[
              { id: 'all', label: 'All Applications', count: totalSubmissions + draftsCount },
              { id: 'draft', label: 'Drafts', count: draftsCount },
              { id: 'submitted', label: 'Submitted', count: dbApps.filter(a => getCategory(a.current_status) === 'submitted').length },
              { id: 'processing', label: 'Processing', count: dbApps.filter(a => getCategory(a.current_status) === 'processing').length },
              { id: 'approved', label: 'Approved', count: dbApps.filter(a => getCategory(a.current_status) === 'approved').length },
              { id: 'rejected', label: 'Rejected', count: dbApps.filter(a => getCategory(a.current_status) === 'rejected').length },
              { id: 'completed', label: 'Completed', count: completedCount }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                style={{
                  padding: '0.5rem 1rem',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: activeTab === tab.id ? 'var(--primary)' : 'transparent',
                  color: activeTab === tab.id ? 'white' : 'var(--text-secondary)',
                  border: activeTab === tab.id ? '1px solid var(--primary)' : '1px solid var(--surface-border)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.375rem',
                  whiteSpace: 'nowrap',
                  transition: 'all var(--transition-fast)'
                }}
              >
                <span>{tab.label}</span>
                <span style={{
                  fontSize: '0.6875rem',
                  paddingInline: '0.375rem',
                  paddingBlock: '0.0625rem',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: activeTab === tab.id ? 'rgba(255, 255, 255, 0.2)' : 'var(--background)',
                  color: activeTab === tab.id ? 'white' : 'var(--text-secondary)'
                }}>{tab.count}</span>
              </button>
            ))}
          </div>

          <div style={{ position: 'relative', width: '260px' }}>
            <span style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }}>
              <Search size={16} />
            </span>
            <input 
              type="text"
              value={searchVal}
              onChange={e => setSearchVal(e.target.value)}
              placeholder="Search by Title / Track ID..."
              className="input-field"
              style={{ paddingLeft: '2.5rem', borderRadius: 'var(--radius-md)', fontSize: '0.8125rem' }}
            />
          </div>
        </div>

        {/* Loading Spinner */}
        {isLoading && (
          <div style={{ textAlign: 'center', padding: '5rem 0' }}>
            <div className="spinner" style={{ marginInline: 'auto', marginBottom: '1.25rem' }} />
            <p style={{ color: 'var(--text-tertiary)', fontSize: '0.875rem' }}>Synchronizing dashboard logs...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div style={{
            padding: '1.5rem',
            backgroundColor: 'var(--danger-light)',
            color: 'var(--danger)',
            borderRadius: 'var(--radius-lg)',
            textAlign: 'center',
            border: '1px solid rgba(239, 68, 68, 0.2)',
            maxWidth: '600px',
            marginInline: 'auto'
          }}>
            <AlertCircle size={32} style={{ marginInline: 'auto', marginBottom: '0.75rem' }} />
            <p style={{ margin: 0, fontWeight: 600 }}>Connection Error</p>
            <p style={{ fontSize: '0.8125rem', margin: '0.25rem 0 1rem' }}>Failed to retrieve official records. Check union connection and retry.</p>
            <button onClick={() => refetch()} className="btn btn-secondary" style={{ fontSize: '0.8125rem' }}>Retry Sync</button>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && filteredDbApps.length === 0 && filteredDrafts.length === 0 && (
          <div style={{ textAlign: 'center', padding: '5rem 0', border: '1px dashed var(--surface-border)', borderRadius: 'var(--radius-lg)' }}>
            <FileMinus size={48} style={{ color: 'var(--text-tertiary)', marginBottom: '1.25rem', opacity: 0.5 }} />
            <h3 style={{ fontSize: '1.125rem', fontWeight: 800, margin: '0 0 0.5rem' }}>No Records Listed</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', maxWidth: '440px', marginInline: 'auto' }}>
              No service application matching this filter state was found. Browse the service directory to make a submission.
            </p>
          </div>
        )}

        {/* Results List */}
        {!isLoading && !error && (filteredDbApps.length > 0 || filteredDrafts.length > 0) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            
            {/* Draft Cards */}
            {filteredDrafts.map(draft => (
              <div 
                key={draft.id} 
                className="card"
                onClick={() => setActiveDraft(draft)}
                style={{
                  padding: '1.25rem 1.5rem',
                  border: '1px solid var(--surface-border)',
                  borderLeft: '4px solid var(--text-tertiary)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)',
                  backgroundColor: 'var(--surface)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <div style={{
                    padding: '0.625rem',
                    backgroundColor: 'var(--background)',
                    color: 'var(--text-tertiary)',
                    borderRadius: 'var(--radius-md)'
                  }}>
                    <Edit3 size={18} />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>
                      {draft.serviceTitleEn} / {draft.serviceTitleBn}
                    </h4>
                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '0.375rem' }}>
                      <span style={{
                        fontSize: '0.6875rem',
                        fontWeight: 700,
                        backgroundColor: 'var(--background)',
                        color: 'var(--text-secondary)',
                        padding: '0.125rem 0.5rem',
                        borderRadius: 'var(--radius-sm)'
                      }}>DRAFT</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                        Last Drafted: {new Date(draft.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <button 
                    onClick={(e) => handleDeleteDraft(draft.id, e)}
                    className="btn btn-ghost" 
                    title="Delete Draft"
                    style={{ padding: '0.5rem', minWidth: 'auto', color: 'var(--danger)' }}
                  >
                    <Trash2 size={16} />
                  </button>
                  <button className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', paddingBlock: '0.375rem', fontSize: '0.75rem' }}>
                    <span>Resume</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            ))}

            {/* DB Submitted Application Cards */}
            {filteredDbApps.map(app => (
              <div 
                key={app.id} 
                className="card"
                onClick={() => setSelectedApp(app)}
                style={{
                  padding: '1.25rem 1.5rem',
                  border: '1px solid var(--surface-border)',
                  borderLeft: `4px solid ${
                    getCategory(app.current_status) === 'completed' ? 'var(--success)' : 
                    getCategory(app.current_status) === 'rejected' ? 'var(--danger)' :
                    getCategory(app.current_status) === 'approved' ? 'var(--success)' :
                    'var(--primary)'
                  }`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)',
                  backgroundColor: 'var(--surface)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <div style={{
                    padding: '0.625rem',
                    backgroundColor: 'var(--primary-light)',
                    color: 'var(--primary)',
                    borderRadius: 'var(--radius-md)'
                  }}>
                    <FileText size={18} />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>
                      {app.schema_snapshot?.title_en} / {app.schema_snapshot?.title_bn}
                    </h4>
                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '0.375rem' }}>
                      {app.tracking_id && (
                        <span style={{
                          fontSize: '0.6875rem',
                          fontWeight: 700,
                          fontFamily: 'monospace',
                          backgroundColor: 'var(--primary-light)',
                          color: 'var(--primary)',
                          padding: '0.125rem 0.5rem',
                          borderRadius: 'var(--radius-sm)',
                          letterSpacing: '0.05em'
                        }}>{app.tracking_id}</span>
                      )}
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                        Submitted: {new Date(app.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <StatusBadge status={app.current_status} type={getStatusType(app.current_status)} />
                  <ArrowRight size={16} style={{ color: 'var(--text-tertiary)' }} />
                </div>
              </div>
            ))}

          </div>
        )}
      </div>

      {/* Slide-over Drawer for Application Details & History Tracking */}
      <Drawer
        isOpen={!!selectedApp}
        onClose={() => setSelectedApp(null)}
        title="Application Status & Details"
        width="480px"
      >
        {selectedApp && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {/* Header info - Tracking ID prominently displayed */}
            <div style={{ padding: '1rem', backgroundColor: 'var(--primary-light)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--primary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Application Tracking ID</span>
                <p style={{ margin: '0.125rem 0 0', fontWeight: 800, fontSize: '1rem', fontFamily: 'monospace', color: 'var(--primary)', letterSpacing: '0.08em' }}>
                  {selectedApp.tracking_id || selectedApp.id.substring(0, 12).toUpperCase()}
                </p>
              </div>
              <StatusBadge status={selectedApp.current_status} type={getStatusType(selectedApp.current_status)} />
            </div>

            {/* Certificate Download Banner — shown whenever a certificate has been issued */}
            {selectedApp.certificate && (
              <div style={{
                padding: '1rem 1.25rem',
                background: 'linear-gradient(135deg, rgba(5,150,105,0.08) 0%, rgba(16,185,129,0.04) 100%)',
                border: '1.5px solid rgba(5,150,105,0.3)',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem'
              }}>
                <div>
                  <div style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.2rem' }}>
                    🎓 Official Certificate Ready
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    Cert No: <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>{selectedApp.certificate.certificate_number}</strong>
                    &nbsp;·&nbsp;Issued {new Date(selectedApp.certificate.issued_at).toLocaleDateString()}
                  </div>
                </div>
                <button
                  onClick={() => handleDownload(selectedApp.id, selectedApp.tracking_id || '')}
                  className="btn btn-primary"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', paddingBlock: '0.5rem', paddingInline: '1rem', fontSize: '0.875rem', flexShrink: 0 }}
                >
                  <Download size={15} />
                  Download PDF
                </button>
              </div>
            )}

            {/* Payment Instructions — shown when Payment Pending or Payment Rejected */}
            {(selectedApp.current_status === 'Payment Pending' ||
              selectedApp.current_status === 'Payment Rejected') &&
              selectedApp.schema_snapshot?.fee_amount > 0 && (
                <div>
                  <h4 style={{ fontSize: '0.8125rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)', marginBottom: '1rem', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.375rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    💳 Complete Payment
                  </h4>
                  <PaymentInstructions
                    applicationId={selectedApp.id}
                    feeAmount={selectedApp.schema_snapshot.fee_amount}
                    trackingId={selectedApp.tracking_id}
                    currentStatus={selectedApp.current_status}
                    rejectionReason={
                      selectedApp.history
                        .filter(h => h.new_status === 'Payment Rejected')
                        .slice(-1)[0]?.comment ?? null
                    }
                    onSuccess={() => {
                      setSelectedApp(null);
                      refetch();
                    }}
                  />
                </div>
              )}

            {/* Premium Digital Certificate preview if status is completed (Issued) */}
            {selectedApp.current_status === 'Issued' && (
              <div style={{
                border: '2px double var(--primary)',
                padding: '1.5rem',
                backgroundColor: '#fff',
                color: '#1e293b',
                borderRadius: 'var(--radius-lg)',
                boxShadow: 'var(--shadow-md)',
                position: 'relative',
                fontFamily: 'serif'
              }}>
                <div style={{ textAlign: 'center', marginBottom: '1rem', borderBottom: '1.5px solid var(--primary)', paddingBottom: '0.75rem' }}>
                  <h5 style={{ margin: 0, fontSize: '0.875rem', color: 'var(--primary)', fontWeight: 800 }}>UNION PARISHAD DIGITAL CERTIFICATE</h5>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.5625rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b' }}>Government of the People's Republic of Bangladesh</p>
                </div>
                
                <p style={{ fontSize: '0.75rem', margin: '0.5rem 0', lineHeight: 1.5, textAlign: 'justify' }}>
                  This is to certify that the application for <strong>{selectedApp.schema_snapshot?.title_en}</strong> submitted by 
                  <strong> {user?.profile?.full_name_en || 'Citizen Applicant'}</strong> has been reviewed, approved, and officially signed by the Union Parishad administrative officer.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.6875rem', marginTop: '1rem', borderTop: '1px dashed #cbd5e1', paddingTop: '0.5rem', color: '#475569' }}>
                  <div><strong>Certificate ID:</strong> {selectedApp.certificate?.certificate_number || selectedApp.tracking_id}</div>
                  <div><strong>Issue Date:</strong> {selectedApp.certificate ? new Date(selectedApp.certificate.issued_at).toLocaleDateString() : new Date(selectedApp.updated_at).toLocaleDateString()}</div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '1.5rem' }}>
                  <div>
                    {selectedApp.certificate?.qr_code_url ? (
                      <img 
                        src={selectedApp.certificate.qr_code_url} 
                        alt="Verification QR Code" 
                        style={{ width: '60px', height: '60px', borderRadius: 'var(--radius-sm)', border: '1px solid #cbd5e1' }} 
                      />
                    ) : (
                      <div style={{ width: '56px', height: '56px', border: '1px solid #cbd5e1', padding: '3px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', borderRadius: 'var(--radius-sm)' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '2px', width: '100%', height: '100%' }}>
                          {[...Array(16)].map((_, i) => (
                            <div key={i} style={{ backgroundColor: (i*3+7)%5===0 ? '#000' : 'transparent', width: '100%', height: '100%' }} />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ borderBottom: '1px solid #475569', width: '120px', marginInline: 'auto', height: '24px', position: 'relative' }}>
                      <span style={{ position: 'absolute', bottom: '2px', left: '10px', fontFamily: 'cursive', fontSize: '0.75rem', color: 'var(--primary)', transform: 'rotate(-5deg)', opacity: 0.8 }}>Parishad Chairman</span>
                    </div>
                    <span style={{ fontSize: '0.5625rem', color: '#64748b', display: 'block', marginTop: '0.25rem' }}>Authorized Chairman Seal</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.25rem' }}>
                  <button 
                    onClick={() => window.print()} 
                    className="btn btn-ghost" 
                    style={{ flex: 1, paddingBlock: '0.375rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem', border: '1px solid var(--surface-border)', color: 'var(--text-secondary)' }}
                  >
                    <Printer size={12} />
                    <span>Print</span>
                  </button>
                  <button 
                    onClick={() => handleDownload(selectedApp.id, selectedApp.tracking_id || '')} 
                    className="btn btn-primary" 
                    style={{ flex: 1, paddingBlock: '0.375rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}
                  >
                    <Download size={12} />
                    <span>Download PDF</span>
                  </button>
                </div>
              </div>
            )}

            {/* Service snapshot details */}
            <div className="card" style={{ padding: '1rem', backgroundColor: 'var(--background)', border: '1px solid var(--surface-border)' }}>
              <h4 style={{ fontSize: '0.9375rem', fontWeight: 700, margin: '0 0 0.5rem' }}>
                {selectedApp.schema_snapshot?.title_en} / {selectedApp.schema_snapshot?.title_bn}
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                <div><strong>Fee:</strong> {selectedApp.schema_snapshot?.fee_amount > 0 ? `${selectedApp.schema_snapshot.fee_amount} BDT` : 'Free'}</div>
                <div><strong>Processing:</strong> {selectedApp.schema_snapshot?.processing_time || 'Instant'}</div>
              </div>
            </div>

            {/* Dynamic answers list */}
            <div>
              <h4 style={{ fontSize: '0.8125rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)', marginBottom: '0.75rem', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.375rem' }}>
                Submitted Form Values
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {selectedApp.schema_snapshot?.fields.map(field => {
                  const val = selectedApp.submitted_values[field.name];
                  return (
                    <div key={field.name} style={{ display: 'grid', gridTemplateColumns: '1.5fr 2fr', gap: '0.5rem', fontSize: '0.8125rem' }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{field.label_en}:</span>
                      <span style={{ wordBreak: 'break-all' }}>{val !== undefined && val !== null ? String(val) : 'N/A'}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Status History — shared ApplicationTimeline, citizen variant */}
            <div>
              <h4 style={{ fontSize: '0.8125rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)', marginBottom: '1rem', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.375rem' }}>
                Application History
              </h4>
              <ApplicationTimeline
                history={selectedApp.history}
                variant="citizen"
                emptyText="No status updates recorded yet."
              />
            </div>

          </div>
        )}
      </Drawer>
    </div>
  );
}
