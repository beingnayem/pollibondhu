import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { 
  Calendar, 
  Plus, 
  Search as SearchIcon, 
  Edit2, 
  Trash2, 
  MapPin, 
  Users, 
  Clock, 
  Check, 
  X,
  ExternalLink,
  Info
} from 'lucide-react';
import { Modal } from './Modal';
import { Drawer } from './Drawer';
import { Pagination } from './Pagination';

interface Registration {
  id: string;
  user_id: string;
  registered_at: string;
  user?: {
    id: string;
    phone: string;
    role: string;
  };
}

interface Event {
  id: string;
  title_en: string;
  title_bn: string;
  description_en: string;
  description_bn: string;
  event_date: string;
  location_en: string;
  location_bn: string;
  max_participants: number | null;
  is_active: boolean;
  registration_count: number;
}

export function EventManagement() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [selectedEventRegs, setSelectedEventRegs] = useState<Event | null>(null);

  // Form states
  const [titleEn, setTitleEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [descEn, setDescEn] = useState('');
  const [descBn, setDescBn] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [locationEn, setLocationEn] = useState('');
  const [locationBn, setLocationBn] = useState('');
  const [maxParticipants, setMaxParticipants] = useState<string>('');
  const [isActive, setIsActive] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch Events
  const { data: events = [], isLoading } = useQuery<Event[]>({
    queryKey: ['admin-events'],
    queryFn: () => apiClient.get<Event[]>('/events')
  });

  // Fetch registrations for selected event in drawer
  const { data: eventRegs = [], isLoading: regsLoading } = useQuery<Registration[]>({
    queryKey: ['admin-event-registrations', selectedEventRegs?.id],
    queryFn: () => apiClient.get<Registration[]>(`/events/${selectedEventRegs?.id}/registrations`),
    enabled: !!selectedEventRegs?.id
  });

  const openCreateModal = () => {
    setEditingEvent(null);
    setTitleEn('');
    setTitleBn('');
    setDescEn('');
    setDescBn('');
    setEventDate('');
    setLocationEn('');
    setLocationBn('');
    setMaxParticipants('');
    setIsActive(true);
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const openEditModal = (event: Event) => {
    setEditingEvent(event);
    setTitleEn(event.title_en);
    setTitleBn(event.title_bn);
    setDescEn(event.description_en);
    setDescBn(event.description_bn);
    // Format ISO string to local datetime-local input format
    const d = new Date(event.event_date);
    const tzOffset = d.getTimezoneOffset() * 60000;
    const localISOTime = (new Date(d.getTime() - tzOffset)).toISOString().slice(0, 16);
    setEventDate(localISOTime);
    setLocationEn(event.location_en);
    setLocationBn(event.location_bn);
    setMaxParticipants(event.max_participants?.toString() || '');
    setIsActive(event.is_active);
    setErrorMsg('');
    setIsModalOpen(true);
  };

  // Mutations
  const createMutation = useMutation({
    mutationFn: (payload: any) => apiClient.post('/events', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      setIsModalOpen(false);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Failed to create event. Make sure the date is not in the past.');
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => apiClient.patch(`/events/${id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      setIsModalOpen(false);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Failed to update event. Make sure the date is not in the past.');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/events/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleEn.trim() || !titleBn.trim() || !eventDate || !locationEn.trim() || !locationBn.trim()) {
      setErrorMsg('Please fill in all mandatory fields.');
      return;
    }

    const payload = {
      title_en: titleEn.trim(),
      title_bn: titleBn.trim(),
      description_en: descEn.trim() || 'No description provided.',
      description_bn: descBn.trim() || 'কোনো বিবরণ দেওয়া হয়নি।',
      event_date: new Date(eventDate).toISOString(),
      location_en: locationEn.trim(),
      location_bn: locationBn.trim(),
      max_participants: maxParticipants ? parseInt(maxParticipants, 10) : null,
      is_active: isActive
    };

    if (editingEvent) {
      updateMutation.mutate({ id: editingEvent.id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleDelete = (id: string, title: string) => {
    if (window.confirm(`Are you sure you want to delete the event "${title}"? This cancels all citizen registrations.`)) {
      deleteMutation.mutate(id);
    }
  };

  const filteredEvents = events.filter(event => 
    event.title_en.toLowerCase().includes(searchTerm.toLowerCase()) ||
    event.title_bn.toLowerCase().includes(searchTerm.toLowerCase()) ||
    event.location_en.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / itemsPerPage));
  const paginatedEvents = filteredEvents.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, fontFamily: 'var(--font-heading)' }}>
            Union Events Management
          </h2>
          <p style={{ color: 'var(--text-secondary)', margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>
            Schedule town hall forums, disaster coordination meetings, medical vaccination campaigns, and view registrants lists.
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Plus size={18} /> Schedule Event
        </button>
      </div>

      {/* Search Filter */}
      <div className="card" style={{ padding: '1rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', backgroundColor: 'var(--surface)', border: '1px solid var(--surface-border)' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '280px' }}>
          <SearchIcon size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input 
            type="text" 
            placeholder="Search by event title, location..." 
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="form-control"
            style={{ paddingLeft: '2.5rem', width: '100%', fontSize: '0.875rem' }}
          />
        </div>
      </div>

      {/* Grid representation */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '4rem' }}>
          <div className="spinner" style={{ marginInline: 'auto', marginBottom: '1rem' }} />
          <p style={{ color: 'var(--text-secondary)' }}>Loading scheduled events...</p>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem', border: '1px dashed var(--surface-border)' }}>
          <Calendar size={48} style={{ color: 'var(--text-tertiary)', marginBottom: '1rem', opacity: 0.6 }} />
          <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.1rem', fontWeight: 750 }}>No Events Scheduled</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', maxWidth: '400px', marginInline: 'auto' }}>
            No registered events match your filters. Click "Schedule Event" to establish a new public forum.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.5rem' }}>
          {paginatedEvents.map(event => {
            const formattedDate = new Date(event.event_date).toLocaleString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            });
            return (
              <div 
                key={event.id} 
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
                      📋 {event.registration_count} Registered
                    </span>
                    {!event.is_active && (
                      <span className="badge badge-danger" style={{ fontSize: '0.65rem' }}>Inactive</span>
                    )}
                  </div>

                  <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>{event.title_en}</h3>
                  <h4 style={{ margin: '0.15rem 0 0.75rem 0', fontSize: '0.95rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{event.title_bn}</h4>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Clock size={13} style={{ color: 'var(--text-tertiary)' }} />
                      <span>{formattedDate}</span>
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <MapPin size={13} style={{ color: 'var(--text-tertiary)' }} />
                      <span>{event.location_en}</span>
                    </span>
                    {event.max_participants && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Users size={13} style={{ color: 'var(--text-tertiary)' }} />
                        <span>Max Capacity: {event.max_participants} citizens</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: '0.5rem', borderTop: '1px solid var(--background)', paddingTop: '0.75rem' }}>
                  <button 
                    className="btn btn-secondary" 
                    onClick={() => openEditModal(event)}
                    style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', fontSize: '0.75rem', paddingBlock: '0.375rem' }}
                  >
                    <Edit2 size={12} /> Edit
                  </button>
                  <button 
                    className="btn btn-ghost" 
                    onClick={() => setSelectedEventRegs(event)}
                    style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', fontSize: '0.75rem', paddingBlock: '0.375rem' }}
                  >
                    <Users size={12} /> Registrants
                  </button>
                  <button 
                    className="btn btn-ghost" 
                    onClick={() => handleDelete(event.id, event.title_en)}
                    style={{ color: 'var(--danger)', padding: '0.375rem', minWidth: '32px' }}
                    title="Delete Event"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {filteredEvents.length > 0 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={filteredEvents.length}
          itemsPerPage={itemsPerPage}
        />
      )}

      {/* Editor Modal */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={editingEvent ? "Edit Event Parameters" : "Schedule Union Event"}
        width="600px"
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Event Title (English) *</label>
              <input 
                type="text" 
                value={titleEn} 
                onChange={(e) => setTitleEn(e.target.value)} 
                className="form-control" 
                required 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Event Title (Bangla) *</label>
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
              <label className="form-label">Event Date & Time *</label>
              <input 
                type="datetime-local" 
                value={eventDate} 
                onChange={(e) => setEventDate(e.target.value)} 
                className="form-control" 
                required 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Max Participants Capacity (Optional)</label>
              <input 
                type="number" 
                value={maxParticipants} 
                onChange={(e) => setMaxParticipants(e.target.value)} 
                placeholder="Unlimited"
                className="form-control" 
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Location Venue (English) *</label>
              <input 
                type="text" 
                value={locationEn} 
                onChange={(e) => setLocationEn(e.target.value)} 
                className="form-control" 
                required 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Location Venue (Bangla) *</label>
              <input 
                type="text" 
                value={locationBn} 
                onChange={(e) => setLocationBn(e.target.value)} 
                className="form-control" 
                required 
              />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input 
              type="checkbox" 
              id="event_is_active"
              checked={isActive} 
              onChange={(e) => setIsActive(e.target.checked)} 
              style={{ width: '16px', height: '16px', cursor: 'pointer' }}
            />
            <label htmlFor="event_is_active" style={{ fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer' }}>
              Active and open for citizen registrations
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
              {editingEvent ? "Save Changes" : "Schedule Event"}
            </button>
          </div>

        </form>
      </Modal>

      {/* Registrants Drawer List */}
      <Drawer
        isOpen={selectedEventRegs !== null}
        onClose={() => setSelectedEventRegs(null)}
        title={selectedEventRegs ? `Registrants List: ${selectedEventRegs.title_en}` : 'Registrants List'}
      >
        <div style={{ padding: '1.25rem 1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          <div style={{ padding: '0.875rem 1.1rem', backgroundColor: 'var(--surface-light)', borderRadius: 'var(--radius-md)', border: '1px solid var(--surface-border)', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <Info size={18} style={{ color: 'var(--primary)', flexShrink: 0 }} />
            <p style={{ fontSize: '0.75rem', margin: 0, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              Capacity status: <strong>{selectedEventRegs?.registration_count} / {selectedEventRegs?.max_participants || 'Unlimited'}</strong> registered.
            </p>
          </div>

          {regsLoading ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <div className="spinner" style={{ marginInline: 'auto' }} />
            </div>
          ) : eventRegs.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', textAlign: 'center', paddingBlock: '2rem' }}>
              No citizens have registered for this event yet.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {eventRegs.map((reg, idx) => {
                const regDate = new Date(reg.registered_at).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                });
                return (
                  <div 
                    key={reg.id}
                    style={{ 
                      padding: '0.875rem 1rem', 
                      backgroundColor: 'var(--surface)', 
                      border: '1px solid var(--surface-border)', 
                      borderRadius: 'var(--radius-md)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.8125rem'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 750, color: 'var(--text-primary)' }}>
                        Citizen Phone: {reg.user?.phone || 'N/A'}
                      </div>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                        Registered: {regDate}
                      </span>
                    </div>
                    <span className="badge" style={{ backgroundColor: 'var(--success-light)', color: 'var(--success)', fontSize: '0.65rem', fontWeight: 800 }}>
                      Registered #{idx + 1}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

        </div>
      </Drawer>
    </div>
  );
}
