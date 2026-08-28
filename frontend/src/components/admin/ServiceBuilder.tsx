import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  ArrowUp, 
  ArrowDown, 
  Check, 
  Settings, 
  FileText, 
  Layers, 
  Info,
  DollarSign,
  Clock,
  CheckSquare,
  X,
  Eye,
  Edit3,
  Loader2
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { ServiceFormRenderer } from '../services/ServiceFormRenderer';

interface FieldInput {
  name: string;
  label_en: string;
  label_bn: string;
  field_type: string;
  is_required: boolean;
  options: string[];
  placeholder_en: string;
  placeholder_bn: string;
  order: number;
}

interface DocInput {
  name_en: string;
  name_bn: string;
  is_mandatory: boolean;
  description_en: string;
  description_bn: string;
}

interface WorkflowInput {
  step_number: number;
  name_en: string;
  name_bn: string;
  responsible_role: string;
  description_en: string;
  description_bn: string;
}

export function ServiceBuilder() {
  const location = useLocation();
  const navigate = useNavigate();

  // Edit mode: if router state has editServiceId, we're editing an existing service
  const editServiceId: string | null = (location.state as any)?.editServiceId ?? null;
  const isEditMode = !!editServiceId;

  // General details
  const [titleEn, setTitleEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [feeAmount, setFeeAmount] = useState('0.00');
  const [processingTime, setProcessingTime] = useState('');
  const [isActive, setIsActive] = useState(true);

  // Lists
  const [fields, setFields] = useState<FieldInput[]>([]);
  const [docs, setDocs] = useState<DocInput[]>([]);
  const [workflowSteps, setWorkflowSteps] = useState<WorkflowInput[]>([]);

  // Certificate Template Config
  const [issuesCertificate, setIssuesCertificate] = useState(false);
  const [certTitleEn, setCertTitleEn] = useState('');
  const [certTitleBn, setCertTitleBn] = useState('');
  const [certTemplateEn, setCertTemplateEn] = useState('');
  const [certTemplateBn, setCertTemplateBn] = useState('');
  const [certFooterEn, setCertFooterEn] = useState('');
  const [certFooterBn, setCertFooterBn] = useState('');
  const [chairmanName, setChairmanName] = useState('');
  const [coChairmanName, setCoChairmanName] = useState('');

  // Status/Error notifications
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewSuccess, setPreviewSuccess] = useState(false);

  // Edit mode: fetch existing service and pre-populate
  const [isFetching, setIsFetching] = useState(isEditMode);

  useEffect(() => {
    if (!editServiceId) return;
    setIsFetching(true);
    apiClient.get<any>(`/services/${editServiceId}`)
      .then((svc) => {
        setTitleEn(svc.title_en ?? '');
        setTitleBn(svc.title_bn ?? '');
        setFeeAmount(String(svc.fee_amount ?? '0.00'));
        setProcessingTime(svc.processing_time ?? '');
        setIsActive(svc.is_active ?? true);
        setFields(
          (svc.fields ?? []).sort((a: any, b: any) => a.order - b.order).map((f: any) => ({
            name: f.name,
            label_en: f.label_en,
            label_bn: f.label_bn,
            field_type: f.field_type,
            is_required: f.is_required,
            options: f.options ?? [],
            placeholder_en: f.placeholder_en ?? '',
            placeholder_bn: f.placeholder_bn ?? '',
            order: f.order,
          }))
        );
        setDocs(
          (svc.document_requirements ?? []).map((d: any) => ({
            name_en: d.name_en,
            name_bn: d.name_bn,
            is_mandatory: d.is_mandatory,
            description_en: d.description_en ?? '',
            description_bn: d.description_bn ?? '',
          }))
        );
        setWorkflowSteps(
          (svc.workflow_steps ?? []).sort((a: any, b: any) => a.step_number - b.step_number).map((w: any) => ({
            step_number: w.step_number,
            name_en: w.name_en,
            name_bn: w.name_bn,
            responsible_role: w.responsible_role,
            description_en: w.description_en ?? '',
            description_bn: w.description_bn ?? '',
          }))
        );
        if (svc.certificate_template) {
          setIssuesCertificate(true);
          setCertTitleEn(svc.certificate_template.title_en ?? '');
          setCertTitleBn(svc.certificate_template.title_bn ?? '');
          setCertTemplateEn(svc.certificate_template.template_text_en ?? '');
          setCertTemplateBn(svc.certificate_template.template_text_bn ?? '');
          setCertFooterEn(svc.certificate_template.footer_text_en ?? '');
          setCertFooterBn(svc.certificate_template.footer_text_bn ?? '');
          setChairmanName(svc.certificate_template.chairman_name ?? '');
          setCoChairmanName(svc.certificate_template.co_chairman_name ?? '');
        }
      })
      .catch(() => {
        setNotification({ type: 'error', message: 'Failed to load service data. Please go back and try again.' });
      })
      .finally(() => setIsFetching(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editServiceId]);

  // Helper: auto-generate field names/slugs
  const generateSlug = (label: string) => {
    return label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/(^_+|_+$)/g, '');
  };

  // --- FIELDS MANAGEMENT ---
  const addField = () => {
    const newField: FieldInput = {
      name: '',
      label_en: '',
      label_bn: '',
      field_type: 'text',
      is_required: false,
      options: [],
      placeholder_en: '',
      placeholder_bn: '',
      order: fields.length
    };
    setFields([...fields, newField]);
  };

  const updateField = (index: number, key: keyof FieldInput, value: any) => {
    const updated = [...fields];
    updated[index] = { ...updated[index], [key]: value };
    if (key === 'label_en' && !updated[index].name) {
      updated[index].name = generateSlug(value);
    }
    setFields(updated);
  };

  const moveField = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === fields.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const updated = [...fields];
    
    // Swap objects
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;

    // Re-assign order priority indexes
    const ordered = updated.map((f, i) => ({ ...f, order: i }));
    setFields(ordered);
  };

  const removeField = (index: number) => {
    const filtered = fields.filter((_, i) => i !== index);
    const ordered = filtered.map((f, i) => ({ ...f, order: i }));
    setFields(ordered);
  };

  const handleAddOption = (fieldIndex: number, optionVal: string) => {
    if (!optionVal.trim()) return;
    const updated = [...fields];
    updated[fieldIndex].options = [...(updated[fieldIndex].options || []), optionVal.trim()];
    setFields(updated);
  };

  const handleRemoveOption = (fieldIndex: number, optionIndex: number) => {
    const updated = [...fields];
    updated[fieldIndex].options = updated[fieldIndex].options.filter((_, i) => i !== optionIndex);
    setFields(updated);
  };

  // --- DOCUMENT REQUIREMENTS ---
  const addDocRequirement = () => {
    setDocs([...docs, { name_en: '', name_bn: '', is_mandatory: true, description_en: '', description_bn: '' }]);
  };

  const updateDoc = (index: number, key: keyof DocInput, value: any) => {
    const updated = [...docs];
    updated[index] = { ...updated[index], [key]: value };
    setDocs(updated);
  };

  const removeDoc = (index: number) => {
    setDocs(docs.filter((_, i) => i !== index));
  };

  // --- WORKFLOW STEPS ---
  const addWorkflowStep = () => {
    const nextStepNum = workflowSteps.length + 1;
    setWorkflowSteps([
      ...workflowSteps,
      {
        step_number: nextStepNum,
        name_en: '',
        name_bn: '',
        responsible_role: 'ServiceOfficer',
        description_en: '',
        description_bn: ''
      }
    ]);
  };

  const updateWorkflow = (index: number, key: keyof WorkflowInput, value: any) => {
    const updated = [...workflowSteps];
    updated[index] = { ...updated[index], [key]: value };
    setWorkflowSteps(updated);
  };

  const removeWorkflowStep = (index: number) => {
    const filtered = workflowSteps.filter((_, i) => i !== index);
    // Re-sequence step numbers
    const sequenced = filtered.map((step, idx) => ({ ...step, step_number: idx + 1 }));
    setWorkflowSteps(sequenced);
  };

  // --- SUBMIT SERVICE TEMPLATE ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotification(null);

    // Validations
    if (!titleEn.trim() || !titleBn.trim()) {
      setNotification({ type: 'error', message: 'English and Bangla Service Titles are required.' });
      return;
    }

    if (fields.length === 0) {
      setNotification({ type: 'error', message: 'You must configure at least one form input field.' });
      return;
    }

    // Check empty field names/labels
    for (let i = 0; i < fields.length; i++) {
      if (!fields[i].name.trim() || !fields[i].label_en.trim() || !fields[i].label_bn.trim()) {
        setNotification({ type: 'error', message: `Input Field #${i + 1} has missing keys or labels.` });
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const payload = {
        title_en: titleEn.trim(),
        title_bn: titleBn.trim(),
        fee_amount: parseFloat(feeAmount) || 0.0,
        processing_time: processingTime.trim() || null,
        is_active: isActive,
        schema_definition: { version: "1.0" },
        fields: fields.map(f => ({
          name: f.name.trim(),
          label_en: f.label_en.trim(),
          label_bn: f.label_bn.trim(),
          field_type: f.field_type,
          is_required: f.is_required,
          options: f.options,
          placeholder_en: f.placeholder_en.trim() || null,
          placeholder_bn: f.placeholder_bn.trim() || null,
          order: f.order
        })),
        document_requirements: docs.map(d => ({
          name_en: d.name_en.trim(),
          name_bn: d.name_bn.trim(),
          is_mandatory: d.is_mandatory,
          description_en: d.description_en.trim() || null,
          description_bn: d.description_bn.trim() || null
        })),
        workflow_steps: workflowSteps.map(w => ({
          step_number: w.step_number,
          name_en: w.name_en.trim(),
          name_bn: w.name_bn.trim(),
          responsible_role: w.responsible_role,
          description_en: w.description_en.trim() || null,
          description_bn: w.description_bn.trim() || null
        })),
        certificate_template: issuesCertificate ? {
          title_en: certTitleEn.trim(),
          title_bn: certTitleBn.trim(),
          template_text_en: certTemplateEn.trim(),
          template_text_bn: certTemplateBn.trim(),
          footer_text_en: certFooterEn.trim() || null,
          footer_text_bn: certFooterBn.trim() || null,
          chairman_name: chairmanName.trim() || null,
          co_chairman_name: coChairmanName.trim() || null
        } : null
      };

      // POST for create, PUT for edit
      if (isEditMode && editServiceId) {
        await apiClient.put(`/services/${editServiceId}`, payload);
        setNotification({ type: 'success', message: 'Service updated successfully!' });
        setTimeout(() => navigate('/admin/services'), 1500);
      } else {
        await apiClient.post('/services', payload);
        setNotification({ type: 'success', message: 'Service template created and published successfully!' });
        // Reset form
        setTitleEn('');
        setTitleBn('');
        setFeeAmount('0.00');
        setProcessingTime('');
        setFields([]);
        setDocs([]);
        setWorkflowSteps([]);
        setIssuesCertificate(false);
        setCertTitleEn('');
        setCertTitleBn('');
        setCertTemplateEn('');
        setCertTemplateBn('');
        setCertFooterEn('');
        setCertFooterBn('');
        setChairmanName('');
        setCoChairmanName('');
      }
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err.message || 'An error occurred while publishing the service.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isPreviewOpen) {
    const previewService = {
      id: 'preview-id',
      title_en: titleEn || 'Service Title Preview',
      title_bn: titleBn || 'সেবা শিরোনাম প্রিভিউ',
      fee_amount: feeAmount || '0.00',
      processing_time: processingTime || null,
      fields: fields.map((f, i) => ({
        name: f.name || `field_${i}`,
        label_en: f.label_en || `Field Label #${i + 1}`,
        label_bn: f.label_bn || `ফিল্ড লেবেল #${i + 1}`,
        field_type: f.field_type,
        is_required: f.is_required,
        options: f.options,
        placeholder_en: f.placeholder_en,
        placeholder_bn: f.placeholder_bn,
        order: f.order
      })),
      document_requirements: docs.map((d, i) => ({
        id: `doc_${i}`,
        name_en: d.name_en || `Document #${i + 1}`,
        name_bn: d.name_bn || `সংযুক্তি #${i + 1}`,
        is_mandatory: d.is_mandatory,
        description_en: d.description_en,
        description_bn: d.description_bn
      }))
    };

    return (
      <div style={{ maxWidth: '720px', marginInline: 'auto', paddingBlock: '2rem' }}>
        <div className="card" style={{ padding: '2rem', border: '1px solid var(--surface-border)', marginBottom: '2rem', backgroundColor: 'var(--surface)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--surface-border)', paddingBottom: '1rem', marginBottom: '1rem' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>Admin Live Form Preview</h3>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>This is exactly what citizens will see when submitting their applications.</p>
            </div>
            <span className="badge badge-success">Interactive Preview</span>
          </div>

          {previewSuccess ? (
            <div style={{ textAlign: 'center', padding: '3rem 0' }}>
              <CheckSquare size={48} style={{ color: 'var(--success)', marginBottom: '1rem', marginInline: 'auto' }} />
              <h4 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Dynamic Validation Passed!</h4>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>The citizen submission format matches your ServiceBuilder schema definition.</p>
              <button onClick={() => { setPreviewSuccess(false); setIsPreviewOpen(false); }} className="btn btn-primary">Return to Editor</button>
            </div>
          ) : (
            <ServiceFormRenderer 
              service={previewService}
              onBack={() => setIsPreviewOpen(false)}
              onSuccess={() => setPreviewSuccess(true)}
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '960px', marginInline: 'auto' }}>
      {/* Loading overlay while fetching service for edit */}
      {isFetching && (
        <div style={{ textAlign: 'center', paddingBlock: '5rem' }}>
          <Loader2 size={40} style={{ color: 'var(--primary)', animation: 'spin 0.8s linear infinite', marginBottom: '1rem' }} />
          <p style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Loading service data…</p>
        </div>
      )}

      {!isFetching && (
      <>
      {/* Banner / Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          {isEditMode ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.25rem' }}>
                <button
                  type="button"
                  onClick={() => navigate('/admin/services')}
                  className="btn btn-ghost"
                  style={{ padding: '0.25rem 0.625rem', fontSize: '0.75rem', border: '1px solid var(--surface-border)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                >
                  ← Back to Services
                </button>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', padding: '0.15rem 0.5rem', borderRadius: 'var(--radius-sm)', backgroundColor: 'rgba(245,158,11,0.1)', color: '#b45309', fontWeight: 700 }}>
                  ✏️ Edit Mode
                </span>
              </div>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, fontFamily: 'var(--font-heading)', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Edit3 size={24} style={{ color: 'var(--primary)' }} />
                Edit Service
              </h2>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
                Modify the service template — all fields are pre-filled with the existing configuration.
              </p>
            </>
          ) : (
            <>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, fontFamily: 'var(--font-heading)', color: 'var(--text-primary)' }}>
                Service Builder Studio
              </h2>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
                Configure bilingual application forms, processing fees, required document attachments, and approval workflows.
              </p>
            </>
          )}
        </div>
      </div>


      {notification && (
        <div style={{
          padding: '1rem',
          borderRadius: 'var(--radius-md)',
          marginBottom: '2rem',
          display: 'flex',
          gap: '0.75rem',
          alignItems: 'center',
          fontSize: '0.875rem',
          backgroundColor: notification.type === 'success' ? 'var(--success-light)' : 'var(--danger-light)',
          color: notification.type === 'success' ? 'var(--success)' : 'var(--danger)',
          border: `1px solid ${notification.type === 'success' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`
        }}>
          <Info size={18} />
          <span>{notification.message}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        
        {/* SECTION 1: GENERAL INFO */}
        <section className="card" style={{ padding: '2rem', border: '1px solid var(--surface-border)', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.75rem' }}>
            <Settings size={18} style={{ color: 'var(--primary)' }} />
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, margin: 0 }}>General Settings</h3>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Service Name (English)</label>
              <input 
                type="text" 
                value={titleEn} 
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="e.g., Citizen Certificate"
                className="input-field"
                required
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Service Name (Bangla)</label>
              <input 
                type="text" 
                value={titleBn} 
                onChange={(e) => setTitleBn(e.target.value)}
                placeholder="যেমন: নাগরিক সনদপত্র"
                className="input-field"
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1.5rem', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <DollarSign size={14} /> Application Fee (BDT)
              </label>
              <input 
                type="number" 
                min="0" 
                step="0.01"
                value={feeAmount} 
                onChange={(e) => setFeeAmount(e.target.value)}
                className="input-field"
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <Clock size={14} /> Processing Duration
              </label>
              <input 
                type="text" 
                value={processingTime} 
                onChange={(e) => setProcessingTime(e.target.value)}
                placeholder="e.g., 3 working days"
                className="input-field"
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Publish Status</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.5rem' }}>
                <input 
                  type="checkbox" 
                  id="isActive"
                  checked={isActive} 
                  onChange={(e) => setIsActive(e.target.checked)}
                  style={{ width: '1.125rem', height: '1.125rem', accentColor: 'var(--primary)' }}
                />
                <label htmlFor="isActive" style={{ fontSize: '0.875rem', fontWeight: 500, cursor: 'pointer' }}>
                  {isActive ? 'Published (Active)' : 'Draft (Unpublished)'}
                </label>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: INPUT FIELDS CONFIGURATION */}
        <section className="card" style={{ padding: '2rem', border: '1px solid var(--surface-border)', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FileText size={18} style={{ color: 'var(--primary)' }} />
              <h3 style={{ fontSize: '1.125rem', fontWeight: 700, margin: 0 }}>Form Fields</h3>
            </div>
            <button 
              type="button" 
              onClick={addField}
              className="btn btn-ghost" 
              style={{ fontSize: '0.8125rem', gap: '0.25rem', color: 'var(--primary)' }}
            >
              <Plus size={16} /> Add Input Field
            </button>
          </div>

          {fields.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-tertiary)' }}>
              <CheckSquare size={36} style={{ marginInline: 'auto', marginBottom: '0.75rem', opacity: 0.5 }} />
              <p style={{ margin: 0, fontSize: '0.875rem' }}>No fields configured yet. Click "Add Input Field" to design the citizen application form.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {fields.map((field, idx) => (
                <div key={idx} style={{
                  padding: '1.5rem',
                  border: '1px solid var(--surface-border)',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--background)',
                  position: 'relative'
                }}>
                  {/* Field Control Header (Reordering & Deletion) */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)' }}>
                      Input Field #{idx + 1}
                    </span>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button 
                        type="button" 
                        onClick={() => moveField(idx, 'up')}
                        disabled={idx === 0}
                        className="btn btn-ghost" 
                        style={{ padding: '0.25rem', minWidth: 'auto' }}
                      >
                        <ArrowUp size={16} />
                      </button>
                      <button 
                        type="button" 
                        onClick={() => moveField(idx, 'down')}
                        disabled={idx === fields.length - 1}
                        className="btn btn-ghost" 
                        style={{ padding: '0.25rem', minWidth: 'auto' }}
                      >
                        <ArrowDown size={16} />
                      </button>
                      <button 
                        type="button" 
                        onClick={() => removeField(idx)}
                        className="btn btn-ghost" 
                        style={{ padding: '0.25rem', minWidth: 'auto', color: 'var(--danger)' }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Fields Config Inputs */}
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Label (English)</label>
                      <input 
                        type="text"
                        value={field.label_en}
                        onChange={(e) => updateField(idx, 'label_en', e.target.value)}
                        placeholder="e.g. Father's Name"
                        className="input-field"
                        required
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Label (Bangla)</label>
                      <input 
                        type="text"
                        value={field.label_bn}
                        onChange={(e) => updateField(idx, 'label_bn', e.target.value)}
                        placeholder="e.g. পিতার নাম"
                        className="input-field"
                        required
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Input Type</label>
                      <select
                        value={field.field_type}
                        onChange={(e) => updateField(idx, 'field_type', e.target.value)}
                        className="input-field"
                        style={{ paddingBlock: '0.5625rem' }}
                      >
                        <option value="text">Short Text</option>
                        <option value="textarea">Paragraph Area</option>
                        <option value="number">Number</option>
                        <option value="date">Date</option>
                        <option value="select">Dropdown Select</option>
                        <option value="radio">Radio Buttons</option>
                        <option value="checkbox">Checkboxes</option>
                        <option value="file">File Upload</option>
                        <option value="phone">Phone Number</option>
                        <option value="NID">National ID (NID)</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', alignItems: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Placeholder (English)</label>
                      <input 
                        type="text"
                        value={field.placeholder_en}
                        onChange={(e) => updateField(idx, 'placeholder_en', e.target.value)}
                        placeholder="Optional placeholder..."
                        className="input-field"
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Placeholder (Bangla)</label>
                      <input 
                        type="text"
                        value={field.placeholder_bn}
                        onChange={(e) => updateField(idx, 'placeholder_bn', e.target.value)}
                        placeholder="ঐচ্ছিক ইঙ্গিত টেক্সট..."
                        className="input-field"
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '1.25rem' }}>
                      <input 
                        type="checkbox" 
                        id={`req-${idx}`}
                        checked={field.is_required} 
                        onChange={(e) => updateField(idx, 'is_required', e.target.checked)}
                        style={{ width: '1rem', height: '1rem', accentColor: 'var(--primary)' }}
                      />
                      <label htmlFor={`req-${idx}`} style={{ fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer' }}>
                        Mandatory / Required Field
                      </label>
                    </div>
                  </div>

                  {/* Options Editor (only for select, radio, checkbox) */}
                  {['select', 'radio', 'checkbox'].includes(field.field_type) && (
                    <div style={{ marginTop: '1.25rem', borderTop: '1px dashed var(--surface-border)', paddingTop: '1rem' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Selection Options</label>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBlock: '0.5rem' }}>
                        {(field.options || []).map((opt, optIdx) => (
                          <span key={optIdx} className="badge badge-success" style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            padding: '0.25rem 0.5rem'
                          }}>
                            {opt}
                            <button 
                              type="button" 
                              onClick={() => handleRemoveOption(idx, optIdx)}
                              style={{ background: 'none', border: 'none', color: '#fff', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                            >
                              <X size={12} />
                            </button>
                          </span>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem', maxWidth: '300px' }}>
                        <input 
                          type="text" 
                          placeholder="Type option and click Add"
                          id={`opt-input-${idx}`}
                          className="input-field"
                          style={{ paddingBlock: '0.375rem' }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const input = e.currentTarget;
                              handleAddOption(idx, input.value);
                              input.value = '';
                            }
                          }}
                        />
                        <button 
                          type="button"
                          onClick={() => {
                            const input = document.getElementById(`opt-input-${idx}`) as HTMLInputElement;
                            if (input) {
                              handleAddOption(idx, input.value);
                              input.value = '';
                            }
                          }}
                          className="btn btn-secondary"
                          style={{ padding: '0.375rem 0.75rem' }}
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Slug view */}
                  <div style={{ marginTop: '0.75rem', fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                    Field ID / Key: <code>{field.name || 'Auto-generated...'}</code>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* SECTION 3: DOCUMENT ATTACHMENTS */}
        <section className="card" style={{ padding: '2rem', border: '1px solid var(--surface-border)', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Layers size={18} style={{ color: 'var(--primary)' }} />
              <h3 style={{ fontSize: '1.125rem', fontWeight: 700, margin: 0 }}>Required Attachments</h3>
            </div>
            <button 
              type="button" 
              onClick={addDocRequirement}
              className="btn btn-ghost" 
              style={{ fontSize: '0.8125rem', gap: '0.25rem', color: 'var(--primary)' }}
            >
              <Plus size={16} /> Add Document Attachment
            </button>
          </div>

          {docs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-tertiary)' }}>
              <p style={{ margin: 0, fontSize: '0.875rem' }}>No attachments required for this service template.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {docs.map((doc, idx) => (
                <div key={idx} style={{
                  padding: '1.25rem',
                  border: '1px solid var(--surface-border)',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--background)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)' }}>
                      Attachment #{idx + 1}
                    </span>
                    <button 
                      type="button" 
                      onClick={() => removeDoc(idx)}
                      className="btn btn-ghost" 
                      style={{ padding: '0.25rem', minWidth: 'auto', color: 'var(--danger)' }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Document Name (English)</label>
                      <input 
                        type="text"
                        value={doc.name_en}
                        onChange={(e) => updateDoc(idx, 'name_en', e.target.value)}
                        placeholder="e.g. NID Copy"
                        className="input-field"
                        required
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Document Name (Bangla)</label>
                      <input 
                        type="text"
                        value={doc.name_bn}
                        onChange={(e) => updateDoc(idx, 'name_bn', e.target.value)}
                        placeholder="যেমন: এনআইডি কপি"
                        className="input-field"
                        required
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '1.25rem' }}>
                      <input 
                        type="checkbox" 
                        id={`doc-req-${idx}`}
                        checked={doc.is_mandatory} 
                        onChange={(e) => updateDoc(idx, 'is_mandatory', e.target.checked)}
                        style={{ width: '1rem', height: '1rem', accentColor: 'var(--primary)' }}
                      />
                      <label htmlFor={`doc-req-${idx}`} style={{ fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer' }}>
                        Mandatory
                      </label>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Instruction / Description (English)</label>
                      <textarea 
                        value={doc.description_en}
                        onChange={(e) => updateDoc(idx, 'description_en', e.target.value)}
                        placeholder="Provide upload instructions..."
                        className="input-field"
                        rows={2}
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Instruction / Description (Bangla)</label>
                      <textarea 
                        value={doc.description_bn}
                        onChange={(e) => updateDoc(idx, 'description_bn', e.target.value)}
                        placeholder="আপলোড সংক্রান্ত নির্দেশনা..."
                        className="input-field"
                        rows={2}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* SECTION 4: APPROVAL WORKFLOW STEPS */}
        <section className="card" style={{ padding: '2rem', border: '1px solid var(--surface-border)', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Layers size={18} style={{ color: 'var(--primary)' }} />
              <h3 style={{ fontSize: '1.125rem', fontWeight: 700, margin: 0 }}>Workflow Approval Steps</h3>
            </div>
            <button 
              type="button" 
              onClick={addWorkflowStep}
              className="btn btn-ghost" 
              style={{ fontSize: '0.8125rem', gap: '0.25rem', color: 'var(--primary)' }}
            >
              <Plus size={16} /> Add Approval Step
            </button>
          </div>

          {workflowSteps.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-tertiary)' }}>
              <p style={{ margin: 0, fontSize: '0.875rem' }}>No steps configured. By default, applications are directly reviewed by Union Admins.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {workflowSteps.map((step, idx) => (
                <div key={idx} style={{
                  padding: '1.25rem',
                  border: '1px solid var(--surface-border)',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--background)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)' }}>
                      Step #{step.step_number} (Sequence Number)
                    </span>
                    <button 
                      type="button" 
                      onClick={() => removeWorkflowStep(idx)}
                      className="btn btn-ghost" 
                      style={{ padding: '0.25rem', minWidth: 'auto', color: 'var(--danger)' }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Step Name (English)</label>
                      <input 
                        type="text"
                        value={step.name_en}
                        onChange={(e) => updateWorkflow(idx, 'name_en', e.target.value)}
                        placeholder="e.g. Field Investigation"
                        className="input-field"
                        required
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Step Name (Bangla)</label>
                      <input 
                        type="text"
                        value={step.name_bn}
                        onChange={(e) => updateWorkflow(idx, 'name_bn', e.target.value)}
                        placeholder="যেমন: জমিন তদন্ত"
                        className="input-field"
                        required
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Responsible Role</label>
                      <select
                        value={step.responsible_role}
                        onChange={(e) => updateWorkflow(idx, 'responsible_role', e.target.value)}
                        className="input-field"
                        style={{ paddingBlock: '0.5625rem' }}
                      >
                        <option value="ServiceOfficer">Service Officer</option>
                        <option value="UnionAdmin">Union Admin</option>
                        <option value="AgricultureOfficer">Agriculture Officer</option>
                        <option value="Moderator">Moderator</option>
                        <option value="SuperAdmin">Super Admin</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Step Description (English)</label>
                      <textarea 
                        value={step.description_en}
                        onChange={(e) => updateWorkflow(idx, 'description_en', e.target.value)}
                        placeholder="What actions are performed in this step..."
                        className="input-field"
                        rows={2}
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)' }}>Step Description (Bangla)</label>
                      <textarea 
                        value={step.description_bn}
                        onChange={(e) => updateWorkflow(idx, 'description_bn', e.target.value)}
                        placeholder="এই ধাপে সম্পন্ন করার বিবরণ..."
                        className="input-field"
                        rows={2}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* CERTIFICATE TEMPLATE */}
        <section className="card" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', border: '1px solid var(--surface-border)', backgroundColor: 'var(--surface)', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: '1.125rem', fontWeight: 800, margin: '0 0 0.25rem', fontFamily: 'var(--font-heading)' }}>
                Certificate Template Configuration / সার্টিফিকেট কনফিগারেশন
              </h3>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', margin: 0 }}>
                Configure whether this service generates an official certificate upon final approval.
              </p>
            </div>
            
            {/* Enable/Disable Toggle */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input 
                type="checkbox"
                id="issuesCertificate"
                checked={issuesCertificate}
                onChange={(e) => setIssuesCertificate(e.target.checked)}
                style={{ width: '1.25rem', height: '1.25rem', accentColor: 'var(--primary)' }}
              />
              <label htmlFor="issuesCertificate" style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', cursor: 'pointer' }}>
                Issues Certificate on Approval
              </label>
            </div>
          </div>

          {issuesCertificate && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', borderTop: '1px solid var(--surface-border)', paddingTop: '1.25rem' }}>
              {/* Certificate Titles */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Certificate Title (English) *</label>
                  <input 
                    type="text"
                    value={certTitleEn}
                    onChange={(e) => setCertTitleEn(e.target.value)}
                    placeholder="e.g. Trade License Certificate"
                    className="input-field"
                    required={issuesCertificate}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Certificate Title (Bangla) *</label>
                  <input 
                    type="text"
                    value={certTitleBn}
                    onChange={(e) => setCertTitleBn(e.target.value)}
                    placeholder="যেমন: ট্রেড লাইসেন্স সনদপত্র"
                    className="input-field"
                    required={issuesCertificate}
                  />
                </div>
              </div>

              {/* Certificate Template Body Text */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    Certificate Template Body Text (English) *
                  </label>
                  <textarea 
                    value={certTemplateEn}
                    onChange={(e) => setCertTemplateEn(e.target.value)}
                    placeholder="This is to certify that {applicant_name_en} residing at Ward {ward_number}, Village {village} is granted this license for {business_name}."
                    className="input-field"
                    rows={4}
                    required={issuesCertificate}
                  />
                  <small style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                    Use placeholders: <code>{`{applicant_name_en}`}</code>, <code>{`{ward_number}`}</code>, <code>{`{village}`}</code>, and any form field keys (e.g. <code>{`{business_name}`}</code>).
                  </small>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    Certificate Template Body Text (Bangla) *
                  </label>
                  <textarea 
                    value={certTemplateBn}
                    onChange={(e) => setCertTemplateBn(e.target.value)}
                    placeholder="এই মর্মে প্রত্যয়ন করা যাচ্ছে যে {applicant_name_bn}, ওয়ার্ড নং {ward_number}, গ্রাম {village} কে {business_name} ব্যবসার জন্য এই লাইসেন্স প্রদান করা হলো।"
                    className="input-field"
                    rows={4}
                    required={issuesCertificate}
                  />
                  <small style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                    প্লেসহোল্ডার ব্যবহার করুন: <code>{`{applicant_name_bn}`}</code>, <code>{`{ward_number}`}</code>, <code>{`{village}`}</code> এবং অন্যান্য ফিল্ড কী।
                  </small>
                </div>
              </div>

              {/* Footer text */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Chairman name for signature block</label>
                  <input type="text" value={chairmanName} onChange={(e) => setChairmanName(e.target.value)} placeholder="e.g. Md. Rahman, Chairman" className="input-field" />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Co-Chairman name for signature block</label>
                  <input type="text" value={coChairmanName} onChange={(e) => setCoChairmanName(e.target.value)} placeholder="e.g. Ms. Akter, Co-Chairman" className="input-field" />
                </div>
              </div>

              {/* Footer text */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Footer Note (English)</label>
                  <input 
                    type="text"
                    value={certFooterEn}
                    onChange={(e) => setCertFooterEn(e.target.value)}
                    placeholder="e.g. This is a system-generated verified certificate."
                    className="input-field"
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Footer Note (Bangla)</label>
                  <input 
                    type="text"
                    value={certFooterBn}
                    onChange={(e) => setCertFooterBn(e.target.value)}
                    placeholder="যেমন: এটি একটি সিস্টেম-জেনারেটেড প্রত্যয়িত সনদপত্র।"
                    className="input-field"
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* SUBMIT CONTROLS */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
          <button 
            type="button" 
            onClick={() => {
              setTitleEn('');
              setTitleBn('');
              setFeeAmount('0.00');
              setProcessingTime('');
              setFields([]);
              setDocs([]);
              setWorkflowSteps([]);
              setIssuesCertificate(false);
              setCertTitleEn('');
              setCertTitleBn('');
              setCertTemplateEn('');
              setCertTemplateBn('');
              setCertFooterEn('');
              setCertFooterBn('');
              setChairmanName('');
              setCoChairmanName('');
              setNotification(null);
            }}
            className="btn btn-secondary" 
            style={{ paddingInline: '2rem' }}
          >
            Clear Fields
          </button>
          <button 
            type="button" 
            onClick={() => setIsPreviewOpen(true)}
            className="btn btn-secondary" 
            style={{ paddingInline: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderColor: 'var(--primary)', color: 'var(--primary)' }}
          >
            <Eye size={18} />
            Live Preview
          </button>
          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ paddingInline: '2.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <span>{isEditMode ? 'Updating...' : 'Saving...'}</span>
            ) : (
              <>
                <Check size={18} />
                {isEditMode ? 'Update Service' : 'Publish Service'}
              </>
            )}
          </button>
        </div>
      </form>
    </>
    )}
    </div>
  );
}
