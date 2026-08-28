import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { 
  Building, 
  Plus, 
  Search as SearchIcon, 
  Edit2, 
  Trash2, 
  MapPin, 
  DollarSign, 
  Calendar, 
  TrendingUp, 
  Clock, 
  Check, 
  X,
  FileText,
  Info,
  ChevronDown
} from 'lucide-react';
import { Modal } from './Modal';
import { Drawer } from './Drawer';

interface TimelineUpdate {
  id: string;
  update_title_en: string;
  update_title_bn: string;
  update_description_en: string;
  update_description_bn: string;
  progress: number;
  updated_at: string;
}

interface Project {
  id: string;
  title_en: string;
  title_bn: string;
  description_en: string;
  description_bn: string;
  budget: number;
  location_en: string;
  location_bn: string;
  start_date: string;
  end_date: string;
  status: string;
  progress: number;
  contractor_name_en: string | null;
  contractor_name_bn: string | null;
  timeline_updates: TimelineUpdate[];
}

export function ProjectManagement() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [selectedProjectTimeline, setSelectedProjectTimeline] = useState<Project | null>(null);

  // Project Form states
  const [titleEn, setTitleEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [descEn, setDescEn] = useState('');
  const [descBn, setDescBn] = useState('');
  const [budget, setBudget] = useState('');
  const [locationEn, setLocationEn] = useState('');
  const [locationBn, setLocationBn] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState('PLANNING');
  const [progress, setProgress] = useState('0');
  const [contractorEn, setContractorEn] = useState('');
  const [contractorBn, setContractorBn] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Milestone timeline Form states
  const [milestoneTitleEn, setMilestoneTitleEn] = useState('');
  const [milestoneTitleBn, setMilestoneTitleBn] = useState('');
  const [milestoneDescEn, setMilestoneDescEn] = useState('');
  const [milestoneDescBn, setMilestoneDescBn] = useState('');
  const [milestoneProgress, setMilestoneProgress] = useState('10');
  const [timelineError, setTimelineError] = useState('');

  // Fetch Projects
  const { data: projects = [], isLoading } = useQuery<Project[]>({
    queryKey: ['admin-projects'],
    queryFn: () => apiClient.get<Project[]>('/projects')
  });

  const openCreateModal = () => {
    setEditingProject(null);
    setTitleEn('');
    setTitleBn('');
    setDescEn('');
    setDescBn('');
    setBudget('');
    setLocationEn('');
    setLocationBn('');
    setStartDate('');
    setEndDate('');
    setStatus('PLANNING');
    setProgress('0');
    setContractorEn('');
    setContractorBn('');
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const openEditModal = (p: Project) => {
    setEditingProject(p);
    setTitleEn(p.title_en);
    setTitleBn(p.title_bn);
    setDescEn(p.description_en);
    setDescBn(p.description_bn);
    setBudget(p.budget.toString());
    setLocationEn(p.location_en);
    setLocationBn(p.location_bn);
    setStartDate(p.start_date.slice(0, 10));
    setEndDate(p.end_date.slice(0, 10));
    setStatus(p.status);
    setProgress(p.progress.toString());
    setContractorEn(p.contractor_name_en || '');
    setContractorBn(p.contractor_name_bn || '');
    setErrorMsg('');
    setIsModalOpen(true);
  };

  // Mutations
  const createMutation = useMutation({
    mutationFn: (payload: any) => apiClient.post('/projects', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-projects'] });
      setIsModalOpen(false);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Failed to establish project. Check dates consistency.');
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => apiClient.patch(`/projects/${id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-projects'] });
      setIsModalOpen(false);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Failed to update project. Check dates consistency.');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/projects/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-projects'] });
    }
  });

  // Timeline checkpoint mutations
  const createMilestoneMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => apiClient.post(`/projects/${id}/updates`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-projects'] });
      setMilestoneTitleEn('');
      setMilestoneTitleBn('');
      setMilestoneDescEn('');
      setMilestoneDescBn('');
      setTimelineError('');
      // Update selected project inside drawer reference to show the new update
      if (selectedProjectTimeline) {
        const found = projects.find(p => p.id === selectedProjectTimeline.id);
        if (found) setSelectedProjectTimeline(found);
      }
    },
    onError: (err: any) => {
      setTimelineError(err.message || 'Failed to post milestone update.');
    }
  });

  const deleteMilestoneMutation = useMutation({
    mutationFn: (updateId: string) => apiClient.delete(`/projects/updates/${updateId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-projects'] });
      if (selectedProjectTimeline) {
        const found = projects.find(p => p.id === selectedProjectTimeline.id);
        if (found) setSelectedProjectTimeline(found);
      }
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleEn.trim() || !titleBn.trim() || !startDate || !endDate || !budget || !locationEn.trim() || !locationBn.trim()) {
      setErrorMsg('Please fill in all mandatory fields.');
      return;
    }

    const payload = {
      title_en: titleEn.trim(),
      title_bn: titleBn.trim(),
      description_en: descEn.trim() || 'Development infrastructure work.',
      description_bn: descBn.trim() || 'উন্নয়ন অবকাঠামো কাজ।',
      budget: parseFloat(budget),
      location_en: locationEn.trim(),
      location_bn: locationBn.trim(),
      start_date: new Date(startDate).toISOString(),
      end_date: new Date(endDate).toISOString(),
      status,
      progress: parseInt(progress, 10),
      contractor_name_en: contractorEn.trim() || null,
      contractor_name_bn: contractorBn.trim() || null
    };

    if (editingProject) {
      updateMutation.mutate({ id: editingProject.id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handlePostMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectTimeline) return;
    if (!milestoneTitleEn.trim() || !milestoneTitleBn.trim() || !milestoneDescEn.trim() || !milestoneDescBn.trim()) {
      setTimelineError('Please fill in all milestone title and description details.');
      return;
    }

    const payload = {
      update_title_en: milestoneTitleEn.trim(),
      update_title_bn: milestoneTitleBn.trim(),
      update_description_en: milestoneDescEn.trim(),
      update_description_bn: milestoneDescBn.trim(),
      progress: parseInt(milestoneProgress, 10)
    };

    createMilestoneMutation.mutate({ id: selectedProjectTimeline.id, payload });
  };

  const handleDelete = (id: string, title: string) => {
    if (window.confirm(`Are you sure you want to delete the project "${title}"? This removes all timeline history.`)) {
      deleteMutation.mutate(id);
    }
  };

  const handleDeleteMilestone = (updateId: string) => {
    if (window.confirm('Delete this timeline update?')) {
      deleteMilestoneMutation.mutate(updateId);
    }
  };

  const filteredProjects = projects.filter(p => 
    p.title_en.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.title_bn.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.location_en.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, fontFamily: 'var(--font-heading)' }}>
            Development Projects
          </h2>
          <p style={{ color: 'var(--text-secondary)', margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>
            Schedule road constructions, solar electrification schemes, tube-well installations, and post progress timeline updates.
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Plus size={18} /> Add Project
        </button>
      </div>

      {/* Filter */}
      <div className="card" style={{ padding: '1rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', backgroundColor: 'var(--surface)', border: '1px solid var(--surface-border)' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '280px' }}>
          <SearchIcon size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input 
            type="text" 
            placeholder="Search by project title, location..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="form-control"
            style={{ paddingLeft: '2.5rem', width: '100%', fontSize: '0.875rem' }}
          />
        </div>
      </div>

      {/* Projects List grid */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '4rem' }}>
          <div className="spinner" style={{ marginInline: 'auto', marginBottom: '1rem' }} />
          <p style={{ color: 'var(--text-secondary)' }}>Loading project records...</p>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem', border: '1px dashed var(--surface-border)' }}>
          <Building size={48} style={{ color: 'var(--text-tertiary)', marginBottom: '1rem', opacity: 0.6 }} />
          <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.1rem', fontWeight: 750 }}>No Projects Found</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', maxWidth: '400px', marginInline: 'auto' }}>
            No development projects match your criteria. Click "Add Project" to schedule a new scheme.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.5rem' }}>
          {filteredProjects.map(project => {
            const formattedBudget = new Intl.NumberFormat('en-BD', { style: 'currency', currency: 'BDT', maximumFractionDigits: 0 }).format(project.budget);
            return (
              <div 
                key={project.id} 
                className="card animate-fade-in" 
                style={{ 
                  padding: '1.5rem', 
                  backgroundColor: 'var(--surface)', 
                  border: '1px solid var(--surface-border)', 
                  borderRadius: 'var(--radius-lg)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '1.25rem',
                  transition: 'all 0.25s ease'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <span className="badge" style={{ fontSize: '0.6875rem', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', padding: '0.25rem 0.5rem', fontWeight: 700 }}>
                      ⚙️ {project.status} ({project.progress}%)
                    </span>
                  </div>

                  <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>{project.title_en}</h3>
                  <h4 style={{ margin: '0.15rem 0 0.75rem 0', fontSize: '0.95rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{project.title_bn}</h4>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <DollarSign size={13} style={{ color: 'var(--text-tertiary)' }} />
                      <span>Budget: <strong>{formattedBudget}</strong></span>
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <MapPin size={13} style={{ color: 'var(--text-tertiary)' }} />
                      <span>{project.location_en}</span>
                    </span>
                    {project.contractor_name_en && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Building size={13} style={{ color: 'var(--text-tertiary)' }} />
                        <span>Contractor: {project.contractor_name_en}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Progress bar */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                    <span>Completion Progress</span>
                    <span>{project.progress}%</span>
                  </div>
                  <div style={{ width: '100%', height: '6px', backgroundColor: 'var(--background)', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{ width: `${project.progress}%`, height: '100%', backgroundColor: 'var(--primary)' }} />
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: '0.5rem', borderTop: '1px solid var(--background)', paddingTop: '0.75rem' }}>
                  <button 
                    className="btn btn-secondary" 
                    onClick={() => openEditModal(project)}
                    style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', fontSize: '0.75rem', paddingBlock: '0.375rem' }}
                  >
                    <Edit2 size={12} /> Edit
                  </button>
                  <button 
                    className="btn btn-ghost" 
                    onClick={() => setSelectedProjectTimeline(project)}
                    style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', fontSize: '0.75rem', paddingBlock: '0.375rem' }}
                  >
                    <TrendingUp size={12} /> Timeline
                  </button>
                  <button 
                    className="btn btn-ghost" 
                    onClick={() => handleDelete(project.id, project.title_en)}
                    style={{ color: 'var(--danger)', padding: '0.375rem', minWidth: '32px' }}
                    title="Delete Project"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Editor Modal */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={editingProject ? "Edit Project Details" : "Establish Development Project"}
        width="600px"
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Project Title (English) *</label>
              <input 
                type="text" 
                value={titleEn} 
                onChange={(e) => setTitleEn(e.target.value)} 
                className="form-control" 
                required 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Project Title (Bangla) *</label>
              <input 
                type="text" 
                value={titleBn} 
                onChange={(e) => setTitleBn(e.target.value)} 
                className="form-control" 
                required 
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Description (English) *</label>
            <textarea 
              value={descEn} 
              onChange={(e) => setDescEn(e.target.value)} 
              className="form-control" 
              rows={2} 
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description (Bangla) *</label>
            <textarea 
              value={descBn} 
              onChange={(e) => setDescBn(e.target.value)} 
              className="form-control" 
              rows={2} 
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Project Budget (BDT) *</label>
              <input 
                type="number" 
                value={budget} 
                onChange={(e) => setBudget(e.target.value)} 
                placeholder="250000"
                className="form-control" 
                required 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Project Current Status *</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="form-control">
                <option value="PLANNING">PLANNING</option>
                <option value="ONGOING">ONGOING</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="SUSPENDED">SUSPENDED</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Start Date *</label>
              <input 
                type="date" 
                value={startDate} 
                onChange={(e) => setStartDate(e.target.value)} 
                className="form-control" 
                required 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Completion End Date *</label>
              <input 
                type="date" 
                value={endDate} 
                onChange={(e) => setEndDate(e.target.value)} 
                className="form-control" 
                required 
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Location (English) *</label>
              <input 
                type="text" 
                value={locationEn} 
                onChange={(e) => setLocationEn(e.target.value)} 
                className="form-control" 
                required 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Location (Bangla) *</label>
              <input 
                type="text" 
                value={locationBn} 
                onChange={(e) => setLocationBn(e.target.value)} 
                className="form-control" 
                required 
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Contractor Name (English)</label>
              <input 
                type="text" 
                value={contractorEn} 
                onChange={(e) => setContractorEn(e.target.value)} 
                className="form-control" 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Contractor Name (Bangla)</label>
              <input 
                type="text" 
                value={contractorBn} 
                onChange={(e) => setContractorBn(e.target.value)} 
                className="form-control" 
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Current Progress Percentage: {progress}%</label>
            <input 
              type="range" 
              min="0" 
              max="100" 
              value={progress} 
              onChange={(e) => setProgress(e.target.value)} 
              className="form-control" 
              style={{ padding: 0 }}
            />
          </div>

          {errorMsg && (
            <p style={{ color: 'var(--danger)', fontSize: '0.8125rem', margin: 0 }}>
              ⚠️ {errorMsg}
            </p>
          )}

          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {editingProject ? "Save Changes" : "Create Project"}
            </button>
          </div>

        </form>
      </Modal>

      {/* Project Progress Timeline Drawer */}
      <Drawer
        isOpen={selectedProjectTimeline !== null}
        onClose={() => setSelectedProjectTimeline(null)}
        title={selectedProjectTimeline ? `Project Timeline: ${selectedProjectTimeline.title_en}` : 'Timeline Updates'}
      >
        <div style={{ padding: '1.25rem 1rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Post Timeline Milestone Update Form */}
          <form onSubmit={handlePostMilestone} style={{ padding: '1rem', backgroundColor: 'var(--surface-light)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--surface-border)', display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 800 }}>Publish Timeline Progress Update</h4>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <input 
                type="text" 
                placeholder="Update Title (English) *"
                value={milestoneTitleEn}
                onChange={(e) => setMilestoneTitleEn(e.target.value)}
                className="form-control"
                style={{ fontSize: '0.75rem', paddingBlock: '0.35rem' }}
                required
              />
              <input 
                type="text" 
                placeholder="Update Title (Bangla) *"
                value={milestoneTitleBn}
                onChange={(e) => setMilestoneTitleBn(e.target.value)}
                className="form-control"
                style={{ fontSize: '0.75rem', paddingBlock: '0.35rem' }}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <textarea 
                placeholder="Description (English) *"
                value={milestoneDescEn}
                onChange={(e) => setMilestoneDescEn(e.target.value)}
                className="form-control"
                rows={2}
                style={{ fontSize: '0.75rem', paddingBlock: '0.35rem' }}
                required
              />
              <textarea 
                placeholder="Description (Bangla) *"
                value={milestoneDescBn}
                onChange={(e) => setMilestoneDescBn(e.target.value)}
                className="form-control"
                rows={2}
                style={{ fontSize: '0.75rem', paddingBlock: '0.35rem' }}
                required
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1 }}>
                <span style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}>New Progress: {milestoneProgress}%</span>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  value={milestoneProgress} 
                  onChange={(e) => setMilestoneProgress(e.target.value)} 
                  style={{ width: '100%', height: '4px' }}
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ fontSize: '0.75rem', padding: '0.4rem 0.75rem' }}>
                Publish Update
              </button>
            </div>

            {timelineError && (
              <p style={{ color: 'var(--danger)', fontSize: '0.75rem', margin: 0 }}>⚠️ {timelineError}</p>
            )}
          </form>

          {/* Timeline Milestones list */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginTop: '0.5rem' }}>
            <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 800 }}>Chrono-Updates Timeline</h4>
            
            {selectedProjectTimeline?.timeline_updates.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.8125rem', textAlign: 'center', paddingBlock: '1rem' }}>
                No progress milestones recorded for this project yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', borderLeft: '2px solid var(--surface-border)', paddingLeft: '1rem', marginLeft: '0.5rem' }}>
                {selectedProjectTimeline?.timeline_updates.map(update => {
                  const updateDate = new Date(update.updated_at).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  });
                  return (
                    <div key={update.id} style={{ position: 'relative', fontSize: '0.8125rem' }}>
                      {/* Timeline dot */}
                      <div style={{ position: 'absolute', left: '-1.45rem', top: '0.2rem', width: '10px', height: '10px', backgroundColor: 'var(--primary)', borderRadius: '50%' }} />
                      
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ fontWeight: 800, color: 'var(--text-primary)' }}>
                            {update.update_title_en} / {update.update_title_bn}
                          </div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                            Posted: {updateDate}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <span className="badge" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)', fontSize: '0.65rem' }}>
                            {update.progress}% Complete
                          </span>
                          <button 
                            className="btn btn-ghost"
                            onClick={() => handleDeleteMilestone(update.id)}
                            style={{ color: 'var(--danger)', padding: '0.15rem' }}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', margin: '0.25rem 0 0 0', lineHeight: 1.4 }}>
                        {update.update_description_en}
                      </p>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', margin: '0.1rem 0 0 0', fontStyle: 'italic', lineHeight: 1.4 }}>
                        {update.update_description_bn}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      </Drawer>
    </div>
  );
}
