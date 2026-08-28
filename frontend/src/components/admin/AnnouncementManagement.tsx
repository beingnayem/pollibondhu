import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { PageLayout } from '../layout/PageLayout';
import { DataTable } from './DataTable';
import { Search } from './Search';
import { Filters } from './Filters';
import { Pagination } from './Pagination';
import { Drawer } from './Drawer';
import { StatusBadge } from './StatusBadge';
import { ConfirmationDialog } from './ConfirmationDialog';
import { 
  Megaphone, 
  Plus, 
  Trash2, 
  Edit3, 
  Calendar, 
  Users, 
  Check
} from 'lucide-react';

interface Announcement {
  id: string;
  title_en: string;
  title_bn: string;
  content_en: string;
  content_bn: string;
  status: 'Draft' | 'Published' | 'Scheduled';
  target_type: 'All' | 'Ward' | 'Group';
  target_value: string | null;
  scheduled_at: string | null;
  expires_at: string | null;
  created_at: string;
}

export function AnnouncementManagement() {
  const queryClient = useQueryClient();
  const [searchVal, setSearchVal] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  
  // Form Drawer states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [titleEn, setTitleEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [contentEn, setContentEn] = useState('');
  const [contentBn, setContentBn] = useState('');
  const [status, setStatus] = useState<'Draft' | 'Published' | 'Scheduled'>('Draft');
  const [targetType, setTargetType] = useState<'All' | 'Ward' | 'Group'>('All');
  const [targetValue, setTargetValue] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  
  // Confirm Delete states
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // 1. Fetch announcements list
  const { data: announcements = [], isLoading } = useQuery<Announcement[]>({
    queryKey: ['admin-announcements'],
    queryFn: () => apiClient.get<Announcement[]>('/announcements')
  });

  // 2. Create/Update mutation
  const saveMutation = useMutation({
    mutationFn: async () => {
      // Validate dates
      const schedTime = status === 'Scheduled' ? new Date(scheduledAt).toISOString() : null;
      const expTime = expiresAt ? new Date(expiresAt).toISOString() : null;
      
      const payload = {
        title_en: titleEn.trim(),
        title_bn: titleBn.trim(),
        content_en: contentEn.trim(),
        content_bn: contentBn.trim(),
        status,
        target_type: targetType,
        target_value: targetType !== 'All' ? targetValue.trim() : null,
        scheduled_at: schedTime,
        expires_at: expTime
      };

      if (editingId) {
        return apiClient.put(`/announcements/${editingId}`, payload);
      } else {
        return apiClient.post('/announcements', payload);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-announcements'] });
      setNotification({
        type: 'success',
        message: editingId ? 'Announcement updated successfully!' : 'Announcement created successfully!'
      });
      closeDrawer();
    },
    onError: (err: any) => {
      setNotification({
        type: 'error',
        message: err.message || 'Failed to save announcement.'
      });
    }
  });

  // 3. Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/announcements/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-announcements'] });
      setNotification({ type: 'success', message: 'Announcement deleted successfully!' });
      setDeletingId(null);
    },
    onError: (err: any) => {
      setNotification({
        type: 'error',
        message: err.message || 'Failed to delete announcement.'
      });
      setDeletingId(null);
    }
  });

  const openCreateForm = () => {
    setEditingId(null);
    setTitleEn('');
    setTitleBn('');
    setContentEn('');
    setContentBn('');
    setStatus('Draft');
    setTargetType('All');
    setTargetValue('');
    setScheduledAt('');
    setExpiresAt('');
    setIsFormOpen(true);
  };

  const openEditForm = (item: Announcement) => {
    setEditingId(item.id);
    setTitleEn(item.title_en);
    setTitleBn(item.title_bn);
    setContentEn(item.content_en);
    setContentBn(item.content_bn);
    setStatus(item.status);
    setTargetType(item.target_type);
    setTargetValue(item.target_value || '');
    
    // Format timestamp back for datetime-local input (YYYY-MM-DDTHH:MM)
    if (item.scheduled_at) {
      setScheduledAt(new Date(item.scheduled_at).toISOString().slice(0, 16));
    } else {
      setScheduledAt('');
    }
    if (item.expires_at) {
      setExpiresAt(new Date(item.expires_at).toISOString().slice(0, 16));
    } else {
      setExpiresAt('');
    }
    
    setIsFormOpen(true);
  };

  const closeDrawer = () => {
    setIsFormOpen(false);
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic validations
    if (status === 'Scheduled' && !scheduledAt) {
      alert('Please select a scheduled release date.');
      return;
    }
    if (targetType !== 'All' && !targetValue) {
      alert('Please provide targeting criteria.');
      return;
    }
    
    saveMutation.mutate();
  };

  // Filter logic
  const filteredAnnouncements = announcements.filter(ann => {
    const matchesSearch = 
      ann.title_en.toLowerCase().includes(searchVal.toLowerCase()) ||
      ann.title_bn.toLowerCase().includes(searchVal.toLowerCase()) ||
      ann.content_en.toLowerCase().includes(searchVal.toLowerCase());
      
    const matchesStatus = 
      statusFilter === 'all' || 
      ann.status.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  // Pagination bounds
  const itemsPerPage = 10;
  const totalPages = Math.ceil(filteredAnnouncements.length / itemsPerPage) || 1;
  const paginatedAnnouncements = filteredAnnouncements.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const getStatusType = (ann: Announcement) => {
    const now = new Date();
    if (ann.status === 'Draft') return 'neutral';
    if (ann.status === 'Scheduled') {
      const sched = ann.scheduled_at ? new Date(ann.scheduled_at) : null;
      if (sched && sched > now) return 'info';
    }
    if (ann.expires_at) {
      const exp = new Date(ann.expires_at);
      if (exp <= now) return 'danger';
    }
    return 'success';
  };

  const getStatusLabel = (ann: Announcement) => {
    const now = new Date();
    if (ann.status === 'Draft') return 'Draft';
    if (ann.status === 'Scheduled') {
      const sched = ann.scheduled_at ? new Date(ann.scheduled_at) : null;
      if (sched && sched > now) return 'Scheduled';
    }
    if (ann.expires_at) {
      const exp = new Date(ann.expires_at);
      if (exp <= now) return 'Expired';
    }
    return 'Published';
  };

  const columns = [
    { 
      header: 'Title / শিরোনাম', 
      accessor: (row: Announcement) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{row.title_en}</div>
          <small style={{ color: 'var(--text-secondary)' }}>{row.title_bn}</small>
        </div>
      ) 
    },
    { 
      header: 'Target Audience', 
      accessor: (row: Announcement) => (
        <span style={{ fontSize: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: 'var(--text-secondary)' }}>
          <Users size={14} /> 
          {row.target_type === 'All' ? 'All Citizens' : row.target_type === 'Ward' ? `Ward ${row.target_value}` : `Group: ${row.target_value}`}
        </span>
      ) 
    },
    {
      header: 'Status',
      accessor: (row: Announcement) => (
        <StatusBadge status={getStatusLabel(row)} type={getStatusType(row)} />
      )
    },
    {
      header: 'Publish Date',
      accessor: (row: Announcement) => (
        <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
          {row.scheduled_at ? new Date(row.scheduled_at).toLocaleDateString() : new Date(row.created_at).toLocaleDateString()}
        </span>
      )
    },
    {
      header: 'Actions',
      accessor: (row: Announcement) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            onClick={(e) => { e.stopPropagation(); openEditForm(row); }}
            className="btn btn-ghost" 
            style={{ padding: '0.25rem', minWidth: 'auto', color: 'var(--primary)' }}
            title="Edit Announcement"
          >
            <Edit3 size={16} />
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); setDeletingId(row.id); }}
            className="btn btn-ghost" 
            style={{ padding: '0.25rem', minWidth: 'auto', color: 'var(--danger)' }}
            title="Delete Announcement"
          >
            <Trash2 size={16} />
          </button>
        </div>
      )
    }
  ];

  return (
    <PageLayout title="Union Bulletin & Announcements">
      {/* Notifications banner */}
      {notification && (
        <div className={`card`} style={{ 
          padding: '1rem', 
          marginBottom: '1.5rem', 
          border: '1px solid',
          borderColor: notification.type === 'success' ? 'rgba(5, 150, 105, 0.2)' : 'rgba(220, 38, 38, 0.2)',
          backgroundColor: notification.type === 'success' ? 'rgba(5, 150, 105, 0.02)' : 'rgba(220, 38, 38, 0.02)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <span style={{ fontSize: '0.875rem', fontWeight: 500, color: notification.type === 'success' ? 'var(--primary)' : 'var(--danger)' }}>
            {notification.message}
          </span>
          <button onClick={() => setNotification(null)} className="btn btn-ghost" style={{ padding: '0.25rem', minWidth: 'auto' }}>×</button>
        </div>
      )}

      {/* Metric overview cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '0.75rem', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', borderRadius: 'var(--radius-md)' }}>
            <Megaphone size={20} />
          </div>
          <div>
            <h4 style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-tertiary)', margin: 0 }}>Total Announcements</h4>
            <span style={{ fontSize: '1.5rem', fontWeight: 800 }}>{announcements.length}</span>
          </div>
        </div>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '0.75rem', backgroundColor: 'rgba(5, 150, 105, 0.1)', color: 'var(--primary)', borderRadius: 'var(--radius-md)' }}>
            <Check size={20} />
          </div>
          <div>
            <h4 style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-tertiary)', margin: 0 }}>Active / Live</h4>
            <span style={{ fontSize: '1.5rem', fontWeight: 800 }}>
              {announcements.filter(a => getStatusLabel(a) === 'Published').length}
            </span>
          </div>
        </div>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '0.75rem', backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', borderRadius: 'var(--radius-md)' }}>
            <Calendar size={20} />
          </div>
          <div>
            <h4 style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-tertiary)', margin: 0 }}>Scheduled Releases</h4>
            <span style={{ fontSize: '1.5rem', fontWeight: 800 }}>
              {announcements.filter(a => getStatusLabel(a) === 'Scheduled').length}
            </span>
          </div>
        </div>
      </div>

      {/* Control Queue Panel */}
      <div className="card" style={{ padding: '1.75rem', border: '1px solid var(--surface-border)', backgroundColor: 'var(--surface)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 0.25rem', fontFamily: 'var(--font-heading)' }}>
              Parishad Bulletins Queue
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: 0 }}>
              Draft, schedule, and expire targeted public announcements.
            </p>
          </div>
          
          <button onClick={openCreateForm} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <Plus size={16} /> Create Announcement
          </button>
        </div>

        {/* Searching & Filters */}
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem', justifyContent: 'space-between' }}>
          <Search value={searchVal} onChange={setSearchVal} placeholder="Search bulletin content..." />
          <Filters
            value={statusFilter}
            onChange={(v) => { setStatusFilter(v); setCurrentPage(1); }}
            options={[
              { label: 'All Statuses', value: 'all' },
              { label: 'Draft', value: 'draft' },
              { label: 'Published', value: 'published' },
              { label: 'Scheduled', value: 'scheduled' }
            ]}
          />
        </div>

        {/* Table Data list */}
        <DataTable
          columns={columns}
          data={paginatedAnnouncements}
          isLoading={isLoading}
          emptyMessage="No announcements found matching the criteria."
        />

        {/* Pagination bar */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={filteredAnnouncements.length}
          itemsPerPage={itemsPerPage}
        />
      </div>

      {/* CREATE/EDIT DRAWER */}
      <Drawer
        isOpen={isFormOpen}
        onClose={closeDrawer}
        title={editingId ? 'Edit Announcement / ঘোষণা সংশোধন' : 'Publish Announcement / ঘোষণা প্রকাশ'}
        width="550px"
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Titles */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Title (English) *</label>
            <input 
              type="text" 
              value={titleEn} 
              onChange={(e) => setTitleEn(e.target.value)} 
              placeholder="e.g. Clean Water Awareness Program" 
              className="input-field" 
              required 
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Title (Bangla) *</label>
            <input 
              type="text" 
              value={titleBn} 
              onChange={(e) => setTitleBn(e.target.value)} 
              placeholder="যেমন: নিরাপদ পানি ব্যবহার সচেতনতা কর্মসূচি" 
              className="input-field" 
              required 
            />
          </div>

          {/* Contents */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Content (English) *</label>
            <textarea 
              value={contentEn} 
              onChange={(e) => setContentEn(e.target.value)} 
              placeholder="Detailed content in English..." 
              className="input-field" 
              rows={4}
              required 
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Content (Bangla) *</label>
            <textarea 
              value={contentBn} 
              onChange={(e) => setContentBn(e.target.value)} 
              placeholder="বিস্তারিত বাংলা ঘোষণা..." 
              className="input-field" 
              rows={4}
              required 
            />
          </div>

          {/* Status Dropdown */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Status</label>
              <select 
                value={status} 
                onChange={(e) => setStatus(e.target.value as any)} 
                className="input-field"
                style={{ paddingBlock: '0.5625rem' }}
              >
                <option value="Draft">Save Draft</option>
                <option value="Published">Publish Instantly</option>
                <option value="Scheduled">Schedule Release</option>
              </select>
            </div>

            {/* Target Audience */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Target Audience</label>
              <select 
                value={targetType} 
                onChange={(e) => {
                  setTargetType(e.target.value as any);
                  setTargetValue('');
                }} 
                className="input-field"
                style={{ paddingBlock: '0.5625rem' }}
              >
                <option value="All">All Citizens</option>
                <option value="Ward">Specific Ward</option>
                <option value="Group">Specific Group / Role</option>
              </select>
            </div>
          </div>

          {/* Conditional Target Value inputs */}
          {targetType === 'Ward' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Ward Number *</label>
              <input 
                type="number" 
                min={1} 
                max={9}
                value={targetValue} 
                onChange={(e) => setTargetValue(e.target.value)} 
                placeholder="e.g. 3" 
                className="input-field" 
                required 
              />
            </div>
          )}

          {targetType === 'Group' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Target Role Group *</label>
              <select 
                value={targetValue} 
                onChange={(e) => setTargetValue(e.target.value)} 
                className="input-field"
                style={{ paddingBlock: '0.5625rem' }}
                required
              >
                <option value="">-- Select Group --</option>
                <option value="Citizen">General Citizens</option>
                <option value="ServiceOfficer">Service Officers</option>
                <option value="AgricultureOfficer">Agriculture Officers</option>
                <option value="Moderator">Moderator Group</option>
              </select>
            </div>
          )}

          {/* Conditional Date inputs */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>
                Scheduled Release Date {status === 'Scheduled' && '*'}
              </label>
              <input 
                type="datetime-local" 
                value={scheduledAt} 
                onChange={(e) => setScheduledAt(e.target.value)} 
                className="input-field" 
                disabled={status !== 'Scheduled'}
                required={status === 'Scheduled'}
              />
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Expiry / Auto-Hide Date</label>
              <input 
                type="datetime-local" 
                value={expiresAt} 
                onChange={(e) => setExpiresAt(e.target.value)} 
                className="input-field" 
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem', borderTop: '1px solid var(--surface-border)', paddingTop: '1.25rem' }}>
            <button 
              type="button" 
              onClick={closeDrawer} 
              className="btn btn-secondary" 
              style={{ flex: 1, paddingBlock: '0.75rem' }}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ flex: 1, paddingBlock: '0.75rem' }}
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? 'Saving...' : editingId ? 'Update Announcement' : 'Publish Announcement'}
            </button>
          </div>
        </form>
      </Drawer>

      {/* CONFIRM DELETE */}
      <ConfirmationDialog
        isOpen={!!deletingId}
        onClose={() => setDeletingId(null)}
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)}
        title="Delete Announcement?"
        message="Are you sure you want to permanently delete this announcement? This action cannot be undone and will immediately hide it from all citizen portals."
        confirmLabel={deleteMutation.isPending ? 'Deleting...' : 'Delete Announcement'}
      />
    </PageLayout>
  );
}
