import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { 
  Building2, 
  Plus, 
  Search as SearchIcon, 
  Edit2, 
  Trash2, 
  ExternalLink,
  Phone,
  Mail,
  MapPin,
  User,
  Globe,
  Check,
  X
} from 'lucide-react';
import { Modal } from './Modal';
import { Pagination } from './Pagination';

interface NGO {
  id: string;
  name_en: string;
  name_bn: string;
  category: string;
  description_en: string;
  description_bn: string;
  phone: string;
  email: string | null;
  website: string | null;
  office_address_en: string;
  office_address_bn: string;
  contact_person_en: string | null;
  contact_person_bn: string | null;
  is_active: boolean;
  created_at: string;
}

const NGO_CATEGORIES = [
  "Microfinance & Loans",
  "Health & Sanitation",
  "Education & Literacy",
  "Agriculture & Farming",
  "Disaster Relief & Aid",
  "Environment & Forestry",
  "Human Rights & Legal Aid",
  "Others"
];

export function NgoManagement() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingNgo, setEditingNgo] = useState<NGO | null>(null);

  // Form states
  const [nameEn, setNameEn] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [category, setCategory] = useState(NGO_CATEGORIES[0]);
  const [descEn, setDescEn] = useState('');
  const [descBn, setDescBn] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [addressEn, setAddressEn] = useState('');
  const [addressBn, setAddressBn] = useState('');
  const [contactEn, setContactEn] = useState('');
  const [contactBn, setContactBn] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch NGOs
  const { data: ngos = [], isLoading } = useQuery<NGO[]>({
    queryKey: ['admin-ngos'],
    queryFn: () => apiClient.get<NGO[]>('/ngos')
  });

  const openCreateModal = () => {
    setEditingNgo(null);
    setNameEn('');
    setNameBn('');
    setCategory(NGO_CATEGORIES[0]);
    setDescEn('');
    setDescBn('');
    setPhone('');
    setEmail('');
    setWebsite('');
    setAddressEn('');
    setAddressBn('');
    setContactEn('');
    setContactBn('');
    setIsActive(true);
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const openEditModal = (ngo: NGO) => {
    setEditingNgo(ngo);
    setNameEn(ngo.name_en);
    setNameBn(ngo.name_bn);
    setCategory(ngo.category);
    setDescEn(ngo.description_en);
    setDescBn(ngo.description_bn);
    setPhone(ngo.phone);
    setEmail(ngo.email || '');
    setWebsite(ngo.website || '');
    setAddressEn(ngo.office_address_en);
    setAddressBn(ngo.office_address_bn);
    setContactEn(ngo.contact_person_en || '');
    setContactBn(ngo.contact_person_bn || '');
    setIsActive(ngo.is_active);
    setErrorMsg('');
    setIsModalOpen(true);
  };

  // Mutations
  const createMutation = useMutation({
    mutationFn: (payload: any) => apiClient.post('/ngos', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-ngos'] });
      setIsModalOpen(false);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Failed to register NGO.');
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => apiClient.patch(`/ngos/${id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-ngos'] });
      setIsModalOpen(false);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Failed to update NGO.');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/ngos/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-ngos'] });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim() || !nameBn.trim() || !phone.trim() || !addressEn.trim() || !addressBn.trim()) {
      setErrorMsg('Please fill in all mandatory English & Bangla fields.');
      return;
    }

    const payload = {
      name_en: nameEn.trim(),
      name_bn: nameBn.trim(),
      category,
      description_en: descEn.trim() || 'No description provided.',
      description_bn: descBn.trim() || 'কোন বিবরণ দেওয়া হয়নি।',
      phone: phone.trim(),
      email: email.trim() || null,
      website: website.trim() || null,
      office_address_en: addressEn.trim(),
      office_address_bn: addressBn.trim(),
      contact_person_en: contactEn.trim() || null,
      contact_person_bn: contactBn.trim() || null,
      is_active: isActive
    };

    if (editingNgo) {
      updateMutation.mutate({ id: editingNgo.id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleDelete = (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to remove ${name} from the directory?`)) {
      deleteMutation.mutate(id);
    }
  };

  // Filtered list
  const filteredNgos = ngos.filter(ngo => {
    const matchesSearch = 
      ngo.name_en.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ngo.name_bn.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ngo.description_en.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ngo.office_address_en.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = categoryFilter === 'All' || ngo.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });
  const totalPages = Math.max(1, Math.ceil(filteredNgos.length / itemsPerPage));
  const paginatedNgos = filteredNgos.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Title block */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, fontFamily: 'var(--font-heading)' }}>
            NGO Directory Management
          </h2>
          <p style={{ color: 'var(--text-secondary)', margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>
            Register, update, and categorize active Non-Governmental Organizations operating in the Parishad.
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Plus size={18} /> Register NGO
        </button>
      </div>

      {/* Filters row */}
      <div className="card" style={{ padding: '1rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', backgroundColor: 'var(--surface)', border: '1px solid var(--surface-border)' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
          <SearchIcon size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input 
            type="text" 
            placeholder="Search by name, description, address..." 
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="form-control"
            style={{ paddingLeft: '2.5rem', width: '100%', fontSize: '0.875rem' }}
          />
        </div>

        <select 
          value={categoryFilter} 
          onChange={(e) => { setCategoryFilter(e.target.value); setCurrentPage(1); }}
          className="form-control"
          style={{ minWidth: '200px', fontSize: '0.875rem' }}
        >
          <option value="All">All Categories</option>
          {NGO_CATEGORIES.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {/* Grid List */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '4rem' }}>
          <div className="spinner" style={{ marginInline: 'auto', marginBottom: '1rem' }} />
          <p style={{ color: 'var(--text-secondary)' }}>Loading NGO registry directory...</p>
        </div>
      ) : filteredNgos.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem', border: '1px dashed var(--surface-border)' }}>
          <Building2 size={48} style={{ color: 'var(--text-tertiary)', marginBottom: '1rem', opacity: 0.6 }} />
          <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.1rem', fontWeight: 750 }}>No NGOs Listed</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', maxWidth: '400px', marginInline: 'auto' }}>
            No registered organizations match your search filters. Click "Register NGO" to list a new organization.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
          {paginatedNgos.map(ngo => (
            <div 
              key={ngo.id} 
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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <span className="badge" style={{ fontSize: '0.6875rem', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', padding: '0.25rem 0.5rem', fontWeight: 700 }}>
                    {ngo.category}
                  </span>
                  {!ngo.is_active && (
                    <span className="badge badge-danger" style={{ fontSize: '0.65rem' }}>Inactive</span>
                  )}
                </div>

                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>{ngo.name_en}</h3>
                <h4 style={{ margin: '0.15rem 0 0.75rem 0', fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{ngo.name_bn}</h4>
                
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0, display: '-webkit-box', WebboxOrient: 'vertical', WebkitLineClamp: 3, overflow: 'hidden' }}>
                  {ngo.description_en}
                </p>

                {/* Meta details list */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '1rem', borderTop: '1px solid var(--background)', paddingTop: '0.75rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <MapPin size={13} style={{ color: 'var(--text-tertiary)' }} />
                    <span>{ngo.office_address_en}</span>
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Phone size={13} style={{ color: 'var(--text-tertiary)' }} />
                    <span>{ngo.phone}</span>
                  </span>
                  {ngo.email && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Mail size={13} style={{ color: 'var(--text-tertiary)' }} />
                      <span>{ngo.email}</span>
                    </span>
                  )}
                  {ngo.website && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Globe size={13} style={{ color: 'var(--text-tertiary)' }} />
                      <a href={ngo.website} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: '0.2rem', textDecoration: 'none' }}>
                        Visit Website <ExternalLink size={10} />
                      </a>
                    </span>
                  )}
                </div>
              </div>

              {/* Action buttons */}
              <div style={{ display: 'flex', gap: '0.75rem', borderTop: '1px solid var(--background)', paddingTop: '0.75rem' }}>
                <button 
                  className="btn btn-secondary" 
                  onClick={() => openEditModal(ngo)}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', paddingBlock: '0.375rem', fontSize: '0.75rem' }}
                >
                  <Edit2 size={13} /> Edit
                </button>
                <button 
                  className="btn btn-ghost" 
                  onClick={() => handleDelete(ngo.id, ngo.name_en)}
                  style={{ color: 'var(--danger)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.375rem', minWidth: '32px' }}
                  title="Remove NGO"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {filteredNgos.length > 0 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={filteredNgos.length}
          itemsPerPage={itemsPerPage}
        />
      )}

      {/* Editor Modal */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={editingNgo ? "Edit NGO Details" : "Register NGO"}
        width="600px"
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">NGO Name (English) *</label>
              <input 
                type="text" 
                value={nameEn} 
                onChange={(e) => setNameEn(e.target.value)} 
                className="form-control" 
                required 
              />
            </div>
            <div className="form-group">
              <label className="form-label">NGO Name (Bangla) *</label>
              <input 
                type="text" 
                value={nameBn} 
                onChange={(e) => setNameBn(e.target.value)} 
                className="form-control" 
                required 
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Category *</label>
            <select 
              value={category} 
              onChange={(e) => setCategory(e.target.value)} 
              className="form-control"
            >
              {NGO_CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Description (English)</label>
            <textarea 
              value={descEn} 
              onChange={(e) => setDescEn(e.target.value)} 
              className="form-control" 
              rows={3} 
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description (Bangla)</label>
            <textarea 
              value={descBn} 
              onChange={(e) => setDescBn(e.target.value)} 
              className="form-control" 
              rows={3} 
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Primary Hotline / Contact Phone *</label>
              <input 
                type="text" 
                value={phone} 
                onChange={(e) => setPhone(e.target.value)} 
                className="form-control" 
                required 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email Address (Optional)</label>
              <input 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                className="form-control" 
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Website URL (Optional)</label>
            <input 
              type="text" 
              value={website} 
              onChange={(e) => setWebsite(e.target.value)} 
              placeholder="https://example.org"
              className="form-control" 
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Office Address (English) *</label>
              <input 
                type="text" 
                value={addressEn} 
                onChange={(e) => setAddressEn(e.target.value)} 
                className="form-control" 
                required 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Office Address (Bangla) *</label>
              <input 
                type="text" 
                value={addressBn} 
                onChange={(e) => setAddressBn(e.target.value)} 
                className="form-control" 
                required 
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Contact Person Name (English)</label>
              <input 
                type="text" 
                value={contactEn} 
                onChange={(e) => setContactEn(e.target.value)} 
                className="form-control" 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Contact Person Name (Bangla)</label>
              <input 
                type="text" 
                value={contactBn} 
                onChange={(e) => setContactBn(e.target.value)} 
                className="form-control" 
              />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input 
              type="checkbox" 
              id="is_active"
              checked={isActive} 
              onChange={(e) => setIsActive(e.target.checked)} 
              style={{ width: '16px', height: '16px', cursor: 'pointer' }}
            />
            <label htmlFor="is_active" style={{ fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer' }}>
              Active and visible in public directory
            </label>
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
              {editingNgo ? "Save Changes" : "Register NGO"}
            </button>
          </div>

        </form>
      </Modal>
    </div>
  );
}
