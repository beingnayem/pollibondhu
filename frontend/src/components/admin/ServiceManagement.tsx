import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Settings,
  PlusCircle,
  Search,
  ToggleLeft,
  ToggleRight,
  Eye,
  Edit3,
  FileText,
  Users,
  Banknote,
  Clock,
  CheckCircle,
  XCircle,
  Award,
  Layers,
  ChevronRight,
  AlertCircle,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { Drawer } from './Drawer';
import { StatusBadge } from './StatusBadge';
import { Pagination } from './Pagination';

// ─── Types ──────────────────────────────────────────────────────────────────
interface ServiceField {
  id: string;
  name: string;
  label_en: string;
  label_bn: string;
  field_type: string;
  is_required: boolean;
  order: number;
}
interface ServiceDocumentRequirement {
  id: string;
  name_en: string;
  name_bn: string;
  is_mandatory: boolean;
}
interface ServiceWorkflowStep {
  id: string;
  step_number: number;
  name_en: string;
  name_bn: string;
  responsible_role: string;
}
interface Service {
  id: string;
  title_en: string;
  title_bn: string;
  fee_amount: string;
  processing_time: string | null;
  is_active: boolean;
  created_at: string;
  fields: ServiceField[];
  document_requirements: ServiceDocumentRequirement[];
  workflow_steps: ServiceWorkflowStep[];
  certificate_template: Record<string, any> | null;
}

// ─── Metric card ────────────────────────────────────────────────────────────
function MetricCard({ icon, label, value, accent }: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  accent: string;
}) {
  return (
    <div className="card" style={{
      display: 'flex', gap: '1rem', alignItems: 'center',
      padding: '1.25rem 1.5rem',
      border: '1px solid var(--surface-border)',
      backgroundColor: 'var(--surface)',
      transition: 'all 0.2s ease',
    }}>
      <div style={{ padding: '0.75rem', backgroundColor: `${accent}15`, color: accent, borderRadius: 'var(--radius-md)', flexShrink: 0 }}>
        {icon}
      </div>
      <div>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>{label}</span>
        <p style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>{value}</p>
      </div>
    </div>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────
export function ServiceManagement() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [selected, setSelected] = useState<Service | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Fetch all services (including inactive)
  const { data: services = [], isLoading, error } = useQuery<Service[]>({
    queryKey: ['admin-services-all'],
    queryFn: async () => {
      return await apiClient.get<Service[]>('/services/all');
    },
  });

  // Toggle active/inactive
  const toggleMutation = useMutation({
    mutationFn: async (serviceId: string) => {
      return await apiClient.patch<Service>(`/services/${serviceId}/toggle-active`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-services-all'] });
    },
  });

  // ─── Filtered view ──────────────────────────────────────────────────────
  const filtered = services.filter(s => {
    const matchSearch =
      s.title_en.toLowerCase().includes(search.toLowerCase()) ||
      s.title_bn.includes(search);
    const matchFilter =
      filter === 'all' ||
      (filter === 'active' && s.is_active) ||
      (filter === 'inactive' && !s.is_active);
    return matchSearch && matchFilter;
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
  const paginatedServices = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const totalActive = services.filter(s => s.is_active).length;
  const totalWithCert = services.filter(s => !!s.certificate_template).length;
  const totalFields = services.reduce((sum, s) => sum + s.fields.length, 0);

  // ─── Render ─────────────────────────────────────────────────────────────
  return (
    <div style={{ maxWidth: '1200px', marginInline: 'auto', paddingBlock: '2.5rem' }}>

      {/* Page header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.5rem', marginBottom: '2.5rem' }}>
        <div>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, margin: 0, fontFamily: 'var(--font-heading)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Settings size={28} style={{ color: 'var(--primary)' }} />
            Service Management
          </h2>
          <p style={{ fontSize: '0.9375rem', color: 'var(--text-secondary)', margin: '0.5rem 0 0' }}>
            View, edit, and toggle all citizen-facing service forms.
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => navigate('/admin/services/builder')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', paddingBlock: '0.625rem', paddingInline: '1.25rem' }}
        >
          <PlusCircle size={16} />
          Create New Service
        </button>
      </div>

      {/* Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        <MetricCard icon={<Layers size={22} />} label="Total Services" value={services.length} accent="var(--primary)" />
        <MetricCard icon={<CheckCircle size={22} />} label="Active" value={totalActive} accent="var(--success)" />
        <MetricCard icon={<XCircle size={22} />} label="Inactive" value={services.length - totalActive} accent="var(--danger)" />
        <MetricCard icon={<Award size={22} />} label="With Certificate" value={totalWithCert} accent="#f59e0b" />
        <MetricCard icon={<FileText size={22} />} label="Total Fields" value={totalFields} accent="var(--info)" />
      </div>

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        <div style={{ position: 'relative', flexGrow: 1, minWidth: '220px' }}>
          <Search size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)', pointerEvents: 'none' }} />
          <input
            type="text"
            className="form-input"
            placeholder="Search services…"
            value={search}
            onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
            style={{ paddingLeft: '2.25rem' }}
          />
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {(['all', 'active', 'inactive'] as const).map(f => (
            <button
              key={f}
              onClick={() => { setFilter(f); setCurrentPage(1); }}
              className={filter === f ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ paddingBlock: '0.375rem', paddingInline: '0.875rem', fontSize: '0.8125rem', border: filter === f ? undefined : '1px solid var(--surface-border)' }}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Table / list */}
      {isLoading && (
        <div style={{ textAlign: 'center', paddingBlock: '4rem', color: 'var(--text-tertiary)' }}>
          <div className="spinner" style={{ margin: '0 auto 1rem', width: 36, height: 36, borderRadius: '50%', border: '3px solid var(--surface-border)', borderTopColor: 'var(--primary)', animation: 'spin 0.8s linear infinite' }} />
          Loading services…
        </div>
      )}

      {!isLoading && error && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem', backgroundColor: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 'var(--radius-lg)', color: 'var(--danger)' }}>
          <AlertCircle size={18} />
          Failed to load services. Please refresh.
        </div>
      )}

      {!isLoading && !error && filtered.length === 0 && (
        <div style={{ textAlign: 'center', paddingBlock: '4rem', color: 'var(--text-tertiary)' }}>
          <Settings size={40} style={{ opacity: 0.3, marginBottom: '0.75rem' }} />
          <p style={{ margin: 0, fontWeight: 600 }}>No services found.</p>
          {search && <p style={{ margin: '0.375rem 0 0', fontSize: '0.875rem' }}>Try clearing your search.</p>}
        </div>
      )}

      {!isLoading && !error && filtered.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {paginatedServices.map(service => (
            <div
              key={service.id}
              className="card"
              style={{
                padding: '1.25rem 1.5rem',
                border: '1px solid var(--surface-border)',
                borderLeft: `4px solid ${service.is_active ? 'var(--success)' : 'var(--surface-border)'}`,
                backgroundColor: service.is_active ? 'var(--surface)' : 'rgba(100,116,139,0.03)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
                flexWrap: 'wrap',
                transition: 'box-shadow 0.2s ease',
              }}
              onMouseEnter={e => { e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; }}
            >
              {/* Left: info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <h4 style={{ margin: 0, fontWeight: 700, fontSize: '1rem', color: service.is_active ? 'var(--text-primary)' : 'var(--text-tertiary)' }}>
                    {service.title_en}
                  </h4>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>/ {service.title_bn}</span>
                  {service.certificate_template && (
                    <span style={{ fontSize: '0.6875rem', backgroundColor: 'rgba(245,158,11,0.1)', color: '#b45309', padding: '0.1rem 0.5rem', borderRadius: 'var(--radius-sm)', fontWeight: 700 }}>
                      🎓 Certificate
                    </span>
                  )}
                  <span style={{
                    fontSize: '0.6875rem', fontWeight: 700, padding: '0.15rem 0.5rem',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: service.is_active ? 'rgba(16,185,129,0.1)' : 'rgba(100,116,139,0.1)',
                    color: service.is_active ? 'var(--success)' : 'var(--text-tertiary)',
                  }}>
                    {service.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '1.25rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Banknote size={12} /> ৳ {parseFloat(service.fee_amount).toLocaleString()}
                  </span>
                  {service.processing_time && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Clock size={12} /> {service.processing_time}
                    </span>
                  )}
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <FileText size={12} /> {service.fields.length} fields
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Users size={12} /> {service.workflow_steps.length} workflow steps
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                    Created: {new Date(service.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Right: actions */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                {/* Toggle active */}
                <button
                  title={service.is_active ? 'Deactivate service' : 'Activate service'}
                  onClick={e => { e.stopPropagation(); toggleMutation.mutate(service.id); }}
                  disabled={toggleMutation.isPending}
                  className="btn btn-ghost"
                  style={{
                    padding: '0.4rem 0.75rem',
                    fontSize: '0.75rem',
                    display: 'flex', alignItems: 'center', gap: '0.3rem',
                    border: '1px solid var(--surface-border)',
                    color: service.is_active ? 'var(--danger)' : 'var(--success)',
                  }}
                >
                  {service.is_active
                    ? <><ToggleRight size={15} /> Deactivate</>
                    : <><ToggleLeft size={15} /> Activate</>
                  }
                </button>

                {/* View details */}
                <button
                  title="View service details"
                  onClick={() => setSelected(service)}
                  className="btn btn-ghost"
                  style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.3rem', border: '1px solid var(--surface-border)' }}
                >
                  <Eye size={15} /> View
                </button>

                {/* Edit in Service Builder */}
                <button
                  title="Edit in Service Builder"
                  onClick={() => navigate('/admin/services/builder', { state: { editServiceId: service.id } })}
                  className="btn btn-primary"
                  style={{ padding: '0.4rem 0.875rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                >
                  <Edit3 size={15} /> Edit
                </button>
              </div>
            </div>
          ))}
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={filtered.length}
            itemsPerPage={itemsPerPage}
          />
        </div>
      )}

      {/* Detail drawer */}
      <Drawer
        isOpen={!!selected}
        onClose={() => setSelected(null)}
        title="Service Details"
        width="500px"
      >
        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

            {/* Header */}
            <div style={{ padding: '1rem', backgroundColor: 'var(--primary-light)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--primary)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: 800, color: 'var(--text-primary)' }}>{selected.title_en}</h3>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.9375rem', color: 'var(--text-secondary)' }}>{selected.title_bn}</p>
                </div>
                <span style={{
                  fontSize: '0.75rem', fontWeight: 700, padding: '0.2rem 0.6rem',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: selected.is_active ? 'rgba(16,185,129,0.12)' : 'rgba(100,116,139,0.12)',
                  color: selected.is_active ? 'var(--success)' : 'var(--text-tertiary)',
                }}>
                  {selected.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>

            {/* Meta grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              {[
                { label: 'Fee', value: `৳ ${parseFloat(selected.fee_amount).toLocaleString()}`, icon: <Banknote size={14} /> },
                { label: 'Processing Time', value: selected.processing_time || '—', icon: <Clock size={14} /> },
                { label: 'Form Fields', value: selected.fields.length.toString(), icon: <FileText size={14} /> },
                { label: 'Doc Requirements', value: selected.document_requirements.length.toString(), icon: <FileText size={14} /> },
                { label: 'Workflow Steps', value: selected.workflow_steps.length.toString(), icon: <Layers size={14} /> },
                { label: 'Certificate', value: selected.certificate_template ? 'Yes' : 'None', icon: <Award size={14} /> },
              ].map(item => (
                <div key={item.label} style={{ padding: '0.75rem', backgroundColor: 'var(--surface-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--surface-border)' }}>
                  <div style={{ fontSize: '0.6875rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.25rem' }}>
                    {item.icon} {item.label}
                  </div>
                  <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: 'var(--text-primary)' }}>{item.value}</div>
                </div>
              ))}
            </div>

            {/* Fields list */}
            {selected.fields.length > 0 && (
              <div>
                <h5 style={{ margin: '0 0 0.75rem', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Form Fields ({selected.fields.length})
                </h5>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                  {selected.fields
                    .sort((a, b) => a.order - b.order)
                    .map(field => (
                      <div key={field.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.5rem 0.75rem', backgroundColor: 'var(--surface)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', fontSize: '0.8125rem' }}>
                        <span style={{ fontWeight: 600 }}>{field.label_en}</span>
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.6875rem', backgroundColor: 'var(--surface-secondary)', padding: '0.1rem 0.4rem', borderRadius: 'var(--radius-xs)', color: 'var(--text-tertiary)', fontFamily: 'monospace' }}>{field.field_type}</span>
                          {field.is_required && (
                            <span style={{ fontSize: '0.6875rem', backgroundColor: 'rgba(239,68,68,0.08)', color: 'var(--danger)', padding: '0.1rem 0.4rem', borderRadius: 'var(--radius-xs)', fontWeight: 700 }}>Required</span>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Workflow steps */}
            {selected.workflow_steps.length > 0 && (
              <div>
                <h5 style={{ margin: '0 0 0.75rem', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Workflow Steps
                </h5>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                  {selected.workflow_steps
                    .sort((a, b) => a.step_number - b.step_number)
                    .map(step => (
                      <div key={step.id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.5rem 0.75rem', backgroundColor: 'var(--surface)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', fontSize: '0.8125rem' }}>
                        <span style={{ fontWeight: 800, fontSize: '0.75rem', color: 'var(--primary)', minWidth: '1.5rem', textAlign: 'center' }}>{step.step_number}</span>
                        <ChevronRight size={12} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
                        <span style={{ flex: 1, fontWeight: 600 }}>{step.name_en}</span>
                        <span style={{ fontSize: '0.6875rem', backgroundColor: 'var(--surface-secondary)', padding: '0.1rem 0.4rem', borderRadius: 'var(--radius-xs)', color: 'var(--text-tertiary)', fontFamily: 'monospace' }}>{step.responsible_role}</span>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div style={{ display: 'flex', gap: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--surface-border)' }}>
              <button
                className={selected.is_active ? 'btn btn-danger' : 'btn btn-primary'}
                onClick={() => {
                  toggleMutation.mutate(selected.id);
                  setSelected(prev => prev ? { ...prev, is_active: !prev.is_active } : null);
                }}
                disabled={toggleMutation.isPending}
                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
              >
                {selected.is_active ? <><ToggleRight size={15} /> Deactivate</> : <><ToggleLeft size={15} /> Activate</>}
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setSelected(null);
                  navigate('/admin/services/builder', { state: { editServiceId: selected.id } });
                }}
                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
              >
                <Edit3 size={15} /> Edit Service
              </button>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
