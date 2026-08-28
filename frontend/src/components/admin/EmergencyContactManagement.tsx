import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { 
  Phone, 
  Plus, 
  Search as SearchIcon, 
  Edit2, 
  Trash2, 
  ShieldAlert, 
  Check, 
  X,
  PhoneCall
} from 'lucide-react';
import { Modal } from './Modal';
import { Pagination } from './Pagination';

interface EmergencyContact {
  id: string;
  name_en: string;
  name_bn: string;
  phone: string;
  category: string;
  is_active: boolean;
  created_at: string;
}

const CONTACT_CATEGORIES = [
  "Fire Service",
  "Police & Security",
  "Hospital & Ambulance",
  "Disaster Management Helpline",
  "Union Parishad Helpline",
  "Other Helplines"
];

export function EmergencyContactManagement() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<EmergencyContact | null>(null);

  // Form states
  const [nameEn, setNameEn] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState(CONTACT_CATEGORIES[0]);
  const [isActive, setIsActive] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch contacts
  const { data: contacts = [], isLoading } = useQuery<EmergencyContact[]>({
    queryKey: ['admin-emergency-contacts'],
    queryFn: () => apiClient.get<EmergencyContact[]>('/emergency-contacts')
  });

  const openCreateModal = () => {
    setEditingContact(null);
    setNameEn('');
    setNameBn('');
    setPhone('');
    setCategory(CONTACT_CATEGORIES[0]);
    setIsActive(true);
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const openEditModal = (contact: EmergencyContact) => {
    setEditingContact(contact);
    setNameEn(contact.name_en);
    setNameBn(contact.name_bn);
    setPhone(contact.phone);
    setCategory(contact.category);
    setIsActive(contact.is_active);
    setErrorMsg('');
    setIsModalOpen(true);
  };

  // Mutations
  const createMutation = useMutation({
    mutationFn: (payload: any) => apiClient.post('/emergency-contacts', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-emergency-contacts'] });
      setIsModalOpen(false);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Failed to add emergency contact.');
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => apiClient.patch(`/emergency-contacts/${id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-emergency-contacts'] });
      setIsModalOpen(false);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Failed to update emergency contact.');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/emergency-contacts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-emergency-contacts'] });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim() || !nameBn.trim() || !phone.trim()) {
      setErrorMsg('Please fill in all mandatory fields.');
      return;
    }

    const payload = {
      name_en: nameEn.trim(),
      name_bn: nameBn.trim(),
      phone: phone.trim(),
      category,
      is_active: isActive
    };

    if (editingContact) {
      updateMutation.mutate({ id: editingContact.id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleDelete = (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to remove ${name} from emergency helpline directory?`)) {
      deleteMutation.mutate(id);
    }
  };

  // Filtered list
  const filteredContacts = contacts.filter(contact => {
    const matchesSearch = 
      contact.name_en.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contact.name_bn.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contact.phone.includes(searchTerm);
    
    const matchesCategory = categoryFilter === 'All' || contact.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });
  const totalPages = Math.max(1, Math.ceil(filteredContacts.length / itemsPerPage));
  const paginatedContacts = filteredContacts.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Title block */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, fontFamily: 'var(--font-heading)' }}>
            Emergency Contact Management
          </h2>
          <p style={{ color: 'var(--text-secondary)', margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>
            Maintain essential disaster response, fire service, police hotline numbers, and ambulance services.
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Plus size={18} /> Add Contact
        </button>
      </div>

      {/* Filters row */}
      <div className="card" style={{ padding: '1rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', backgroundColor: 'var(--surface)', border: '1px solid var(--surface-border)' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
          <SearchIcon size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input 
            type="text" 
            placeholder="Search by contact name, phone number..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="form-control"
            style={{ paddingLeft: '2.5rem', width: '100%', fontSize: '0.875rem' }}
          />
        </div>

        <select 
          value={categoryFilter} 
          onChange={(e) => { setCategoryFilter(e.target.value); setCurrentPage(1); }}
          className="form-control"
          style={{ minWidth: '220px', fontSize: '0.875rem' }}
        >
          <option value="All">All Categories</option>
          {CONTACT_CATEGORIES.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {/* Grid List */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '4rem' }}>
          <div className="spinner" style={{ marginInline: 'auto', marginBottom: '1rem' }} />
          <p style={{ color: 'var(--text-secondary)' }}>Loading helpline directory...</p>
        </div>
      ) : filteredContacts.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem', border: '1px dashed var(--surface-border)' }}>
          <ShieldAlert size={48} style={{ color: 'var(--text-tertiary)', marginBottom: '1rem', opacity: 0.6 }} />
          <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.1rem', fontWeight: 750 }}>No Contacts Registered</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', maxWidth: '400px', marginInline: 'auto' }}>
            No emergency contacts match your search parameters. Click "Add Contact" to establish a new hotline.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
          {paginatedContacts.map(contact => (
            <div 
              key={contact.id} 
              className="card animate-fade-in" 
              style={{ 
                padding: '1.25rem 1.5rem', 
                backgroundColor: 'var(--surface)', 
                border: '1px solid var(--surface-border)', 
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '1rem',
                transition: 'all 0.2s ease'
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                  <span className="badge" style={{ fontSize: '0.6875rem', backgroundColor: 'var(--danger-light)', color: 'var(--danger)', padding: '0.2rem 0.45rem', fontWeight: 700 }}>
                    {contact.category}
                  </span>
                  {!contact.is_active && (
                    <span className="badge badge-danger" style={{ fontSize: '0.65rem' }}>Inactive</span>
                  )}
                </div>

                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>{contact.name_en}</h3>
                <h4 style={{ margin: '0.1rem 0 0.75rem 0', fontSize: '0.875rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{contact.name_bn}</h4>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <a 
                    href={`tel:${contact.phone}`} 
                    className="btn btn-secondary" 
                    style={{ 
                      flex: 1, 
                      display: 'inline-flex', 
                      alignItems: 'center', 
                      justifyContent: 'center', 
                      gap: '0.4rem', 
                      fontWeight: 750, 
                      color: 'var(--danger)', 
                      backgroundColor: 'var(--danger-light)', 
                      border: '1px solid rgba(239,68,68,0.2)',
                      paddingBlock: '0.5rem',
                      borderRadius: 'var(--radius-md)'
                    }}
                    title="Click to dial"
                  >
                    <PhoneCall size={14} /> {contact.phone}
                  </a>
                </div>
              </div>

              {/* Action buttons */}
              <div style={{ display: 'flex', gap: '0.75rem', borderTop: '1px solid var(--background)', paddingTop: '0.75rem' }}>
                <button 
                  className="btn btn-secondary" 
                  onClick={() => openEditModal(contact)}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', paddingBlock: '0.375rem', fontSize: '0.75rem' }}
                >
                  <Edit2 size={13} /> Edit
                </button>
                <button 
                  className="btn btn-ghost" 
                  onClick={() => handleDelete(contact.id, contact.name_en)}
                  style={{ color: 'var(--danger)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.375rem', minWidth: '32px' }}
                  title="Remove Contact"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {filteredContacts.length > 0 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={filteredContacts.length}
          itemsPerPage={itemsPerPage}
        />
      )}

      {/* Editor Modal */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={editingContact ? "Edit Emergency Contact" : "Add Emergency Contact"}
        width="500px"
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          
          <div className="form-group">
            <label className="form-label">Contact/Helpline Name (English) *</label>
            <input 
              type="text" 
              value={nameEn} 
              onChange={(e) => setNameEn(e.target.value)} 
              placeholder="e.g. Baniachong Fire Station"
              className="form-control" 
              required 
            />
          </div>

          <div className="form-group">
            <label className="form-label">Contact/Helpline Name (Bangla) *</label>
            <input 
              type="text" 
              value={nameBn} 
              onChange={(e) => setNameBn(e.target.value)} 
              placeholder="e.g. বানিয়াচং ফায়ার স্টেশন"
              className="form-control" 
              required 
            />
          </div>

          <div className="form-group">
            <label className="form-label">Phone Hotline Number *</label>
            <input 
              type="text" 
              value={phone} 
              onChange={(e) => setPhone(e.target.value)} 
              placeholder="e.g. 01711XXXXXX or 999"
              className="form-control" 
              required 
            />
            <small style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginTop: '0.25rem', display: 'block' }}>
              One-tap call action triggers dialer application for mobile screen visits.
            </small>
          </div>

          <div className="form-group">
            <label className="form-label">Category *</label>
            <select 
              value={category} 
              onChange={(e) => setCategory(e.target.value)} 
              className="form-control"
            >
              {CONTACT_CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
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
              Active and visible in emergency helpline directory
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
              {editingContact ? "Save Changes" : "Add Contact"}
            </button>
          </div>

        </form>
      </Modal>
    </div>
  );
}
