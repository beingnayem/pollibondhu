import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { Pagination } from './Pagination';
import { 
  Sprout, 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  Calendar, 
  BookOpen, 
  Info,
  X,
  FileText
} from 'lucide-react';

interface Crop {
  id: string;
  name_en: string;
  name_bn: string;
  season_en: string;
  season_bn: string;
  sowing_time_en: string | null;
  sowing_time_bn: string | null;
  harvesting_time_en: string | null;
  harvesting_time_bn: string | null;
  description_en: string | null;
  description_bn: string | null;
  guidelines_en: string | null;
  guidelines_bn: string | null;
}

export function AgricultureManagement() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [seasonFilter, setSeasonFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;
  const [selectedCrop, setSelectedCrop] = useState<Crop | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    name_en: '',
    name_bn: '',
    season_en: 'Rabi',
    season_bn: 'রবি',
    sowing_time_en: '',
    sowing_time_bn: '',
    harvesting_time_en: '',
    harvesting_time_bn: '',
    description_en: '',
    description_bn: '',
    guidelines_en: '',
    guidelines_bn: ''
  });

  // Query crops
  const { data: crops = [], isLoading } = useQuery<Crop[]>({
    queryKey: ['admin-crops', searchTerm, seasonFilter],
    queryFn: () => apiClient.get('/crops', {
      params: {
        search: searchTerm || undefined,
        season: seasonFilter || undefined
      }
    })
  });

  // Mutations
  const createMutation = useMutation({
    mutationFn: (newCrop: any) => apiClient.post('/crops', newCrop),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-crops'] });
      setIsFormOpen(false);
      resetForm();
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, updatedData }: { id: string; updatedData: any }) => 
      apiClient.put(`/crops/${id}`, updatedData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-crops'] });
      setIsFormOpen(false);
      setSelectedCrop(null);
      resetForm();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/crops/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-crops'] });
    }
  });

  const resetForm = () => {
    setFormData({
      name_en: '',
      name_bn: '',
      season_en: 'Rabi',
      season_bn: 'রবি',
      sowing_time_en: '',
      sowing_time_bn: '',
      harvesting_time_en: '',
      harvesting_time_bn: '',
      description_en: '',
      description_bn: '',
      guidelines_en: '',
      guidelines_bn: ''
    });
  };

  const handleEditClick = (crop: Crop) => {
    setSelectedCrop(crop);
    setFormData({
      name_en: crop.name_en,
      name_bn: crop.name_bn,
      season_en: crop.season_en,
      season_bn: crop.season_bn,
      sowing_time_en: crop.sowing_time_en || '',
      sowing_time_bn: crop.sowing_time_bn || '',
      harvesting_time_en: crop.harvesting_time_en || '',
      harvesting_time_bn: crop.harvesting_time_bn || '',
      description_en: crop.description_en || '',
      description_bn: crop.description_bn || '',
      guidelines_en: crop.guidelines_en || '',
      guidelines_bn: crop.guidelines_bn || ''
    });
    setIsFormOpen(true);
  };

  const handleCreateClick = () => {
    setSelectedCrop(null);
    resetForm();
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedCrop) {
      updateMutation.mutate({ id: selectedCrop.id, updatedData: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this crop advisory?')) {
      deleteMutation.mutate(id);
    }
  };

  // Stats calculation
  const totalCropsCount = crops.length;
  const rabiCount = crops.filter(c => c.season_en.toLowerCase().includes('rabi') || c.season_bn.includes('রবি')).length;
  const kharifCount = crops.filter(c => c.season_en.toLowerCase().includes('kharif') || c.season_bn.includes('খরিপ')).length;
  const totalPages = Math.max(1, Math.ceil(crops.length / itemsPerPage));
  const paginatedCrops = crops.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="container" style={{ padding: '2rem 0', animation: 'fadeIn 0.25s ease' }}>
      
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Sprout size={32} style={{ color: 'var(--primary)' }} />
            Agriculture content management
          </h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Publish seasonal crop information, sowing & harvesting times, and guidelines.</p>
        </div>
        <button 
          onClick={handleCreateClick}
          className="btn btn-primary" 
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}
        >
          <Plus size={18} /> Add Crop profile
        </button>
      </div>

      {/* Analytics Cards banner */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '1.5rem',
        marginBottom: '2rem'
      }}>
        <div className="glass" style={{ padding: '1.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--surface-border)' }}>
          <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Total Crops Registered</span>
          <h3 style={{ fontSize: '2.25rem', fontWeight: 800, margin: '0.5rem 0 0 0', color: 'var(--primary)' }}>{totalCropsCount}</h3>
        </div>
        <div className="glass" style={{ padding: '1.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--surface-border)' }}>
          <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Rabi Crops (Winter)</span>
          <h3 style={{ fontSize: '2.25rem', fontWeight: 800, margin: '0.5rem 0 0 0', color: 'var(--warning)' }}>{rabiCount}</h3>
        </div>
        <div className="glass" style={{ padding: '1.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--surface-border)' }}>
          <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Kharif Crops (Summer/Rainy)</span>
          <h3 style={{ fontSize: '2.25rem', fontWeight: 800, margin: '0.5rem 0 0 0', color: 'var(--success)' }}>{kharifCount}</h3>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="glass" style={{
        padding: '1.25rem',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--surface-border)',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '1rem',
        marginBottom: '2rem',
        alignItems: 'center'
      }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '260px' }}>
          <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input 
            type="text" 
            placeholder="Search crop by name, description..." 
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="form-control"
            style={{ paddingLeft: '2.75rem', width: '100%' }}
          />
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Season:</span>
          <select 
            value={seasonFilter} 
            onChange={(e) => { setSeasonFilter(e.target.value); setCurrentPage(1); }}
            className="form-control"
            style={{ minWidth: '150px' }}
          >
            <option value="">All Seasons</option>
            <option value="Rabi">Rabi / রবি</option>
            <option value="Kharif-1">Kharif-1 / খরিপ-১</option>
            <option value="Kharif-2">Kharif-2 / খরিপ-২</option>
          </select>
        </div>
      </div>

      {/* Crop list table */}
      <div className="glass" style={{ borderRadius: 'var(--radius-lg)', border: '1px solid var(--surface-border)', overflow: 'hidden' }}>
        <table className="table" style={{ margin: 0, width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ backgroundColor: 'var(--surface-light)', borderBottom: '1px solid var(--surface-border)' }}>
              <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 700 }}>Crop Name</th>
              <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 700 }}>Season</th>
              <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 700 }}>Sowing Time</th>
              <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 700 }}>Harvesting Time</th>
              <th style={{ padding: '1rem', textAlign: 'center', fontWeight: 700 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={5} style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  Loading crops advisory records...
                </td>
              </tr>
            ) : crops.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  No crops found. Click 'Add Crop profile' to create one.
                </td>
              </tr>
            ) : (
              paginatedCrops.map((crop) => (
                <tr key={crop.id} style={{ borderBottom: '1px solid var(--surface-border)' }}>
                  <td style={{ padding: '1rem' }}>
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{crop.name_en}</div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>{crop.name_bn}</div>
                  </td>
                  <td style={{ padding: '1rem' }}>
                    <span className="badge" style={{
                      backgroundColor: (crop.season_en.toLowerCase().includes('rabi') || crop.season_bn.includes('রবি')) ? 'var(--warning-light)' : 'var(--success-light)',
                      color: (crop.season_en.toLowerCase().includes('rabi') || crop.season_bn.includes('রবি')) ? 'var(--warning)' : 'var(--success)',
                      fontWeight: 600,
                      padding: '0.25rem 0.5rem',
                      borderRadius: 'var(--radius-sm)'
                    }}>
                      {crop.season_en} ({crop.season_bn})
                    </span>
                  </td>
                  <td style={{ padding: '1rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                    <div>{crop.sowing_time_en || '—'}</div>
                    <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>{crop.sowing_time_bn || '—'}</div>
                  </td>
                  <td style={{ padding: '1rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                    <div>{crop.harvesting_time_en || '—'}</div>
                    <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>{crop.harvesting_time_bn || '—'}</div>
                  </td>
                  <td style={{ padding: '1rem', textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                      <button 
                        onClick={() => handleEditClick(crop)}
                        className="btn btn-ghost" 
                        style={{ padding: '0.375rem', minWidth: 'auto', color: 'var(--primary)' }}
                        title="Edit Crop profile"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button 
                        onClick={() => handleDelete(crop.id)}
                        className="btn btn-ghost" 
                        style={{ padding: '0.375rem', minWidth: 'auto', color: 'var(--danger)' }}
                        title="Delete Crop profile"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
          )}
        </tbody>
        </table>
      </div>

      {crops.length > 0 && (
        <div style={{ marginTop: '1rem' }}>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={crops.length}
            itemsPerPage={itemsPerPage}
          />
        </div>
      )}

      {/* Slide-over Drawer / Modal Form */}
      {isFormOpen && (
        <div className="viewport-drawer-overlay" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          zIndex: 100,
          display: 'flex',
          justifyContent: 'flex-end',
          animation: 'fadeIn 0.2s ease'
        }}>
          <div className="viewport-drawer-panel" style={{
            width: '100%',
            maxWidth: '640px',
            backgroundColor: 'var(--surface)',
            height: '100%',
            overflowY: 'auto',
            padding: '2rem',
            boxShadow: 'var(--shadow-xl)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
            position: 'relative'
          }}>
            <button 
              onClick={() => setIsFormOpen(false)}
              style={{ position: 'absolute', right: '1.5rem', top: '1.5rem', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
            >
              <X size={24} />
            </button>

            <div>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 0.5rem 0' }}>
                {selectedCrop ? 'Edit Crop Profile' : 'Add New Crop Profile'}
              </h3>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Fill out seasonal advisory guidelines for the farming community.</p>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 600 }}>Crop Name (English) *</label>
                  <input 
                    type="text"
                    required
                    value={formData.name_en}
                    onChange={(e) => setFormData({ ...formData, name_en: e.target.value })}
                    className="form-control"
                    placeholder="e.g. Wheat"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 600 }}>Crop Name (Bengali) *</label>
                  <input 
                    type="text"
                    required
                    value={formData.name_bn}
                    onChange={(e) => setFormData({ ...formData, name_bn: e.target.value })}
                    className="form-control"
                    placeholder="যেমন: গম"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 600 }}>Season (English) *</label>
                  <select 
                    value={formData.season_en}
                    onChange={(e) => setFormData({ ...formData, season_en: e.target.value })}
                    className="form-control"
                  >
                    <option value="Rabi">Rabi</option>
                    <option value="Kharif-1">Kharif-1</option>
                    <option value="Kharif-2">Kharif-2</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 600 }}>Season (Bengali) *</label>
                  <select 
                    value={formData.season_bn}
                    onChange={(e) => setFormData({ ...formData, season_bn: e.target.value })}
                    className="form-control"
                  >
                    <option value="রবি">রবি</option>
                    <option value="খরিপ-১">খরিপ-১</option>
                    <option value="খরিপ-২">খরিপ-২</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 600 }}>Sowing Time (English)</label>
                  <input 
                    type="text"
                    value={formData.sowing_time_en}
                    onChange={(e) => setFormData({ ...formData, sowing_time_en: e.target.value })}
                    className="form-control"
                    placeholder="e.g. Mid November to December"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 600 }}>Sowing Time (Bengali)</label>
                  <input 
                    type="text"
                    value={formData.sowing_time_bn}
                    onChange={(e) => setFormData({ ...formData, sowing_time_bn: e.target.value })}
                    className="form-control"
                    placeholder="যেমন: কার্তিক থেকে অগ্রহায়ণ"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 600 }}>Harvesting Time (English)</label>
                  <input 
                    type="text"
                    value={formData.harvesting_time_en}
                    onChange={(e) => setFormData({ ...formData, harvesting_time_en: e.target.value })}
                    className="form-control"
                    placeholder="e.g. March to April"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 600 }}>Harvesting Time (Bengali)</label>
                  <input 
                    type="text"
                    value={formData.harvesting_time_bn}
                    onChange={(e) => setFormData({ ...formData, harvesting_time_bn: e.target.value })}
                    className="form-control"
                    placeholder="যেমন: ফাল্গুন থেকে চৈত্র"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 600 }}>Description (English)</label>
                <textarea 
                  value={formData.description_en}
                  onChange={(e) => setFormData({ ...formData, description_en: e.target.value })}
                  className="form-control"
                  rows={3}
                  placeholder="Summarize the crop and general requirements..."
                />
              </div>

              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 600 }}>Description (Bengali)</label>
                <textarea 
                  value={formData.description_bn}
                  onChange={(e) => setFormData({ ...formData, description_bn: e.target.value })}
                  className="form-control"
                  rows={3}
                  placeholder="ফসলের সংক্ষিপ্ত বিবরণ এবং সাধারণ চাহিদা লিখুন..."
                />
              </div>

              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 600 }}>Guidelines & Advisory (English)</label>
                <textarea 
                  value={formData.guidelines_en}
                  onChange={(e) => setFormData({ ...formData, guidelines_en: e.target.value })}
                  className="form-control"
                  rows={4}
                  placeholder="Detailed soil, fertilizer, watering advisories..."
                />
              </div>

              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 600 }}>Guidelines & Advisory (Bengali)</label>
                <textarea 
                  value={formData.guidelines_bn}
                  onChange={(e) => setFormData({ ...formData, guidelines_bn: e.target.value })}
                  className="form-control"
                  rows={4}
                  placeholder="মাটি প্রস্তুতকরণ, সার প্রয়োগ, সেচ ও বালাই ব্যবস্থাপনা লিখুন..."
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button 
                  type="button" 
                  onClick={() => setIsFormOpen(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  style={{ fontWeight: 600 }}
                >
                  {selectedCrop ? 'Update Crop' : 'Create Crop'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
