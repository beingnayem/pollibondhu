import { useState } from 'react';
import { 
  ArrowLeft, 
  ArrowRight,
  Check, 
  Upload, 
  FileText, 
  Clock, 
  DollarSign,
  AlertCircle
} from 'lucide-react';
import { apiClient } from '../../api/client';

interface FieldConfig {
  name: string;
  label_en: string;
  label_bn: string;
  field_type: string;
  is_required: boolean;
  options: string[] | null;
  placeholder_en: string | null;
  placeholder_bn: string | null;
  order: number;
}

interface DocConfig {
  id: string;
  name_en: string;
  name_bn: string;
  is_mandatory: boolean;
  description_en: string | null;
  description_bn: string | null;
}

interface ServiceFormSchema {
  id: string;
  title_en: string;
  title_bn: string;
  fee_amount: string;
  processing_time: string | null;
  fields: FieldConfig[];
  document_requirements: DocConfig[];
}

interface ServiceFormRendererProps {
  service: ServiceFormSchema;
  onBack: () => void;
  onSuccess: () => void;
  initialValues?: Record<string, any>;
  onSaveDraft?: (values: Record<string, any>) => void;
}

export function ServiceFormRenderer({ 
  service, 
  onBack, 
  onSuccess,
  initialValues,
  onSaveDraft
}: ServiceFormRendererProps) {
  const [step, setStep] = useState(1);
  const [formValues, setFormValues] = useState<Record<string, any>>(initialValues || {});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [draftMessage, setDraftMessage] = useState<string | null>(null);

  const handleSaveDraft = () => {
    if (onSaveDraft) {
      onSaveDraft(formValues);
      setDraftMessage('Draft progress saved successfully! / খসড়া সফলভাবে সংরক্ষণ করা হয়েছে!');
      setTimeout(() => {
        setDraftMessage(null);
      }, 4000);
    }
  };

  const PHONE_REGEX = /^(?:\+88|88)?(01[3-9]\d{8})$/;
  const NID_REGEX = /^\d{10}$|^\d{13}$|^\d{17}$/;

  const handleInputChange = (fieldName: string, val: any) => {
    setFormValues(prev => ({ ...prev, [fieldName]: val }));
    if (errors[fieldName]) {
      setErrors(prev => {
        const next = { ...prev };
        delete next[fieldName];
        return next;
      });
    }
  };

  // Validates fields (Step 2)
  const validateFields = () => {
    const newErrors: Record<string, string> = {};
    service.fields.forEach(field => {
      const val = formValues[field.name];
      if (field.is_required) {
        if (val === undefined || val === null || String(val).trim() === "") {
          newErrors[field.name] = "Required field. / এটি আবশ্যক।";
          return;
        }
      }
      if (val !== undefined && val !== null && String(val).trim() !== "") {
        if (field.field_type === 'phone') {
          if (!PHONE_REGEX.test(String(val))) {
            newErrors[field.name] = "Invalid BD phone number. / সঠিক নম্বর দিন।";
          }
        } else if (field.field_type === 'NID') {
          if (!NID_REGEX.test(String(val))) {
            newErrors[field.name] = "Must be 10, 13, or 17 digits. / এনআইডি ১০, ১৩ বা ১৭ সংখ্যার হতে হবে।";
          }
        } else if (field.field_type === 'number') {
          if (isNaN(Number(val))) {
            newErrors[field.name] = "Must be numeric value. / সঠিক সংখ্যা লিখুন।";
          }
        }
      }
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Validates document requirements (Step 3)
  const validateDocuments = () => {
    const newErrors: Record<string, string> = {};
    service.document_requirements.forEach(doc => {
      const fileKey = `attachment_${doc.name_en.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
      const val = formValues[fileKey];
      if (doc.is_mandatory) {
        if (!val || String(val).trim() === "") {
          newErrors[fileKey] = "Attachment required. / ফাইল সংযুক্ত করা আবশ্যক।";
        }
      }
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNextStep = () => {
    if (step === 1) {
      setStep(2);
    } else if (step === 2) {
      if (validateFields()) setStep(3);
    } else if (step === 3) {
      if (validateDocuments()) setStep(4);
    }
  };

  const handlePrevStep = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleSubmit = async () => {
    setGeneralError(null);
    setIsSubmitting(true);
    try {
      const payload = {
        form_id: service.id,
        submitted_values: formValues
      };
      await apiClient.post('/applications', payload);
      onSuccess();
    } catch (err: any) {
      setGeneralError(err.message || 'Submission failed. Please check attachments and fields.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Wizard Steps progress bar
  const renderProgressBar = () => {
    const steps = [
      { num: 1, label: 'Overview' },
      { num: 2, label: 'Fill Details' },
      { num: 3, label: 'Documents' },
      { num: 4, label: 'Review' }
    ];
    return (
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem', position: 'relative', paddingInline: '1rem' }}>
        {/* Horizontal Line Background */}
        <div style={{
          position: 'absolute',
          left: '3rem',
          right: '3rem',
          top: '18px',
          height: '2px',
          backgroundColor: 'var(--surface-border)',
          zIndex: 1
        }} />

        {/* Horizontal Line Progress */}
        <div style={{
          position: 'absolute',
          left: '3rem',
          width: `${((step - 1) / 3) * 82}%`,
          top: '18px',
          height: '2px',
          backgroundColor: 'var(--primary)',
          zIndex: 1,
          transition: 'width 0.3s ease'
        }} />

        {steps.map(s => (
          <div key={s.num} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 2, position: 'relative' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              backgroundColor: step >= s.num ? 'var(--primary)' : 'var(--surface)',
              color: step >= s.num ? 'white' : 'var(--text-secondary)',
              border: `2px solid ${step >= s.num ? 'var(--primary)' : 'var(--surface-border)'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '0.875rem',
              transition: 'all 0.3s ease'
            }}>
              {step > s.num ? <Check size={16} /> : s.num}
            </div>
            <span style={{
              fontSize: '0.75rem',
              fontWeight: step === s.num ? 700 : 500,
              color: step === s.num ? 'var(--primary)' : 'var(--text-secondary)',
              marginTop: '0.5rem'
            }}>{s.label}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div style={{ maxWidth: '720px', marginInline: 'auto' }}>
      
      {/* Back button */}
      {step === 1 && (
        <button 
          onClick={onBack}
          className="btn btn-ghost"
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', paddingLeft: 0 }}
        >
          <ArrowLeft size={18} />
          <span>Back to Services / সেবাসমূহে ফিরে যান</span>
        </button>
      )}

      {/* Progress wizard */}
      {renderProgressBar()}

      {draftMessage && (
        <div style={{
          padding: '1rem',
          backgroundColor: 'var(--primary-light)',
          color: 'var(--primary)',
          borderRadius: 'var(--radius-md)',
          marginBottom: '1.5rem',
          display: 'flex',
          gap: '0.5rem',
          alignItems: 'center',
          fontSize: '0.875rem',
          border: '1px solid var(--primary)',
          animation: 'fadeIn 0.3s ease'
        }}>
          <Check size={18} />
          <span>{draftMessage}</span>
        </div>
      )}

      {generalError && (
        <div style={{
          padding: '1rem',
          backgroundColor: 'var(--danger-light)',
          color: 'var(--danger)',
          borderRadius: 'var(--radius-md)',
          marginBottom: '1.5rem',
          display: 'flex',
          gap: '0.5rem',
          alignItems: 'center',
          fontSize: '0.875rem',
          border: '1px solid rgba(239, 68, 68, 0.2)'
        }}>
          <AlertCircle size={18} />
          <span>{generalError}</span>
        </div>
      )}

      {/* STEP 1: SERVICE OVERVIEW */}
      {step === 1 && (
        <div className="card" style={{ padding: '2.5rem', border: '1px solid var(--surface-border)', backgroundColor: 'var(--surface)' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>{service.title_en}</h2>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0.25rem 0 1.5rem', color: 'var(--primary)' }}>{service.title_bn}</h3>
          
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1.5rem',
            padding: '1.25rem',
            backgroundColor: 'var(--background)',
            borderRadius: 'var(--radius-lg)',
            marginBottom: '2rem',
            border: '1px solid var(--surface-border)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ padding: '0.5rem', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', borderRadius: 'var(--radius-md)' }}>
                <DollarSign size={20} />
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Total Fee / মোট ফি</span>
                <p style={{ margin: 0, fontWeight: 700, fontSize: '1rem' }}>
                  {parseFloat(service.fee_amount) > 0 ? `${service.fee_amount} BDT` : 'Free / বিনামূল্যে'}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ padding: '0.5rem', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', borderRadius: 'var(--radius-md)' }}>
                <Clock size={20} />
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Processing Time / সময়সীমা</span>
                <p style={{ margin: 0, fontWeight: 700, fontSize: '1rem' }}>
                  {service.processing_time || 'Instant / তাৎক্ষণিক'}
                </p>
              </div>
            </div>
          </div>

          <div style={{ marginBottom: '2.5rem' }}>
            <h4 style={{ fontSize: '0.9375rem', fontWeight: 700, marginBottom: '0.75rem' }}>Application Requirements / প্রয়োজনীয় তথ্যাদি:</h4>
            <ul style={{ paddingLeft: '1.25rem', fontSize: '0.875rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <li>Must fill out {service.fields.length} dynamic field questions correctly.</li>
              {service.document_requirements.length > 0 ? (
                <li>Must upload {service.document_requirements.filter(d => d.is_mandatory).length} mandatory scan documents.</li>
              ) : (
                <li>No mandatory document attachments required.</li>
              )}
            </ul>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
            <button type="button" onClick={onBack} className="btn btn-secondary">Cancel</button>
            <button type="button" onClick={handleNextStep} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              Start Application / আবেদন শুরু করুন
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: DYNAMIC FORM FIELDS */}
      {step === 2 && (
        <div className="card" style={{ padding: '2.5rem', border: '1px solid var(--surface-border)', backgroundColor: 'var(--surface)' }}>
          <h4 style={{ fontSize: '1.125rem', fontWeight: 700, borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.75rem', marginBottom: '1.5rem' }}>
            Fill Form Information / আবেদন ফরমের তথ্যাবলী
          </h4>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2.5rem' }}>
            {service.fields.map((field) => {
              const hasError = !!errors[field.name];
              return (
                <div key={field.name} style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {field.label_en} / {field.label_bn}
                    {field.is_required && <span style={{ color: 'var(--danger)', marginLeft: '0.25rem' }}>*</span>}
                  </label>

                  {field.field_type === 'textarea' ? (
                    <textarea
                      value={formValues[field.name] || ''}
                      onChange={(e) => handleInputChange(field.name, e.target.value)}
                      placeholder={field.placeholder_en || field.placeholder_bn || ''}
                      className="input-field"
                      rows={4}
                      style={{ border: hasError ? '1px solid var(--danger)' : undefined }}
                    />
                  ) : field.field_type === 'select' ? (
                    <select
                      value={formValues[field.name] || ''}
                      onChange={(e) => handleInputChange(field.name, e.target.value)}
                      className="input-field"
                      style={{ paddingBlock: '0.625rem', border: hasError ? '1px solid var(--danger)' : undefined }}
                    >
                      <option value="">Select option / অপশন নির্ধারণ করুন</option>
                      {(field.options || []).map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : field.field_type === 'radio' ? (
                    <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.25rem', flexWrap: 'wrap' }}>
                      {(field.options || []).map(opt => (
                        <label key={opt} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer' }}>
                          <input
                            type="radio"
                            name={field.name}
                            value={opt}
                            checked={formValues[field.name] === opt}
                            onChange={() => handleInputChange(field.name, opt)}
                            style={{ accentColor: 'var(--primary)', width: '1rem', height: '1rem' }}
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  ) : field.field_type === 'checkbox' ? (
                    <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.25rem', flexWrap: 'wrap' }}>
                      {(field.options || []).map(opt => {
                        const currentList = formValues[field.name] || [];
                        const isChecked = currentList.includes(opt);
                        return (
                          <label key={opt} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                const nextList = isChecked 
                                  ? currentList.filter((x: string) => x !== opt)
                                  : [...currentList, opt];
                                handleInputChange(field.name, nextList);
                              }}
                              style={{ accentColor: 'var(--primary)', width: '1rem', height: '1rem' }}
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  ) : field.field_type === 'file' ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <div style={{
                        padding: '1.5rem',
                        border: `2px dashed ${hasError ? 'var(--danger)' : 'var(--surface-border)'}`,
                        borderRadius: 'var(--radius-md)',
                        textAlign: 'center',
                        backgroundColor: 'var(--surface)',
                        cursor: 'pointer'
                      }} onClick={() => {
                        handleInputChange(field.name, `uploads/${field.name}_signed_upload.pdf`);
                      }}>
                        {formValues[field.name] ? (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', color: 'var(--success)' }}>
                            <Check size={20} />
                            <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>File Uploaded: {formValues[field.name].split('/').pop()}</span>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', color: 'var(--text-tertiary)' }}>
                            <Upload size={24} />
                            <span style={{ fontSize: '0.8125rem' }}>Click to upload file</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <input
                      type={field.field_type === 'number' ? 'number' : field.field_type === 'date' ? 'date' : 'text'}
                      value={formValues[field.name] || ''}
                      onChange={(e) => handleInputChange(field.name, e.target.value)}
                      placeholder={field.placeholder_en || field.placeholder_bn || ''}
                      className="input-field"
                      style={{ border: hasError ? '1px solid var(--danger)' : undefined }}
                    />
                  )}

                  {hasError && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--danger)', marginTop: '0.125rem', fontWeight: 500 }}>
                      {errors[field.name]}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <button type="button" onClick={handlePrevStep} className="btn btn-secondary">Back</button>
            {onSaveDraft && (
              <button 
                type="button" 
                onClick={handleSaveDraft} 
                className="btn btn-secondary"
                style={{ borderColor: 'var(--primary)', color: 'var(--primary)', backgroundColor: 'var(--primary-light)' }}
              >
                Save Draft / খসড়া সংরক্ষণ
              </button>
            )}
            <button type="button" onClick={handleNextStep} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              Next: Attach Documents
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: DOCUMENT UPLOADS */}
      {step === 3 && (
        <div className="card" style={{ padding: '2.5rem', border: '1px solid var(--surface-border)', backgroundColor: 'var(--surface)' }}>
          <h4 style={{ fontSize: '1.125rem', fontWeight: 700, borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.75rem', marginBottom: '1.5rem' }}>
            Upload Required Documents / প্রয়োজনীয় সংযুক্তি
          </h4>

          {service.document_requirements.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
              No document attachments are required for this service application.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2.5rem' }}>
              {service.document_requirements.map((doc, idx) => {
                const fileKey = `attachment_${doc.name_en.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
                const isUploaded = !!formValues[fileKey];
                const hasError = doc.is_mandatory && errors[fileKey];

                return (
                  <div key={idx} style={{
                    padding: '1.25rem',
                    border: `1px solid ${hasError ? 'var(--danger)' : 'var(--surface-border)'}`,
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--surface)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '1rem'
                  }}>
                    <div>
                      <h5 style={{ fontSize: '0.875rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <FileText size={16} style={{ color: 'var(--primary)' }} />
                        {doc.name_en} / {doc.name_bn}
                        {doc.is_mandatory && <span style={{ color: 'var(--danger)' }}>*</span>}
                      </h5>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', margin: '0.25rem 0 0' }}>
                        {doc.description_en || doc.description_bn || 'Official certified scan copy.'}
                      </p>
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={() => {
                          handleInputChange(fileKey, `uploads/${fileKey}_attachment.pdf`);
                        }}
                        className={isUploaded ? "btn btn-ghost" : "btn btn-secondary"}
                        style={{
                          padding: '0.5rem 1rem',
                          fontSize: '0.8125rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.375rem',
                          color: isUploaded ? 'var(--success)' : undefined
                        }}
                      >
                        {isUploaded ? (
                          <>
                            <Check size={16} />
                            <span>Uploaded</span>
                          </>
                        ) : (
                          <>
                            <Upload size={16} />
                            <span>Attach File</span>
                          </>
                        )}
                      </button>
                      {hasError && (
                        <p style={{ fontSize: '0.75rem', color: 'var(--danger)', margin: '0.25rem 0 0', textAlign: 'right' }}>
                          Attachment required.
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <button type="button" onClick={handlePrevStep} className="btn btn-secondary">Back</button>
            {onSaveDraft && (
              <button 
                type="button" 
                onClick={handleSaveDraft} 
                className="btn btn-secondary"
                style={{ borderColor: 'var(--primary)', color: 'var(--primary)', backgroundColor: 'var(--primary-light)' }}
              >
                Save Draft / খসড়া সংরক্ষণ
              </button>
            )}
            <button type="button" onClick={handleNextStep} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              Next: Review Summary
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: REVIEW SUMMARY */}
      {step === 4 && (
        <div className="card" style={{ padding: '2.5rem', border: '1px solid var(--surface-border)', backgroundColor: 'var(--surface)' }}>
          <h4 style={{ fontSize: '1.125rem', fontWeight: 700, borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.75rem', marginBottom: '1.5rem' }}>
            Review Application Details / আবেদন প্রাক-পর্যালোচনা
          </h4>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2.5rem' }}>
            
            {/* Info table */}
            <div>
              <h5 style={{ fontSize: '0.8125rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>Form Fields Summary</h5>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', backgroundColor: 'var(--background)', padding: '1.25rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--surface-border)' }}>
                {service.fields.map(field => {
                  const val = formValues[field.name];
                  return (
                    <div key={field.name} style={{ display: 'grid', gridTemplateColumns: '1.5fr 2fr', gap: '0.5rem', fontSize: '0.875rem' }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{field.label_en}:</span>
                      <span style={{ wordBreak: 'break-all' }}>{val !== undefined && val !== null ? String(val) : 'N/A'}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Attachments table */}
            <div>
              <h5 style={{ fontSize: '0.8125rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>Uploaded Attachments</h5>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', backgroundColor: 'var(--background)', padding: '1.25rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--surface-border)' }}>
                {service.document_requirements.length === 0 ? (
                  <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>No attachments.</span>
                ) : (
                  service.document_requirements.map((doc, idx) => {
                    const fileKey = `attachment_${doc.name_en.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
                    const val = formValues[fileKey];
                    return (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                        <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{doc.name_en}:</span>
                        <span style={{ color: val ? 'var(--success)' : 'var(--text-tertiary)' }}>
                          {val ? val.split('/').pop() : 'Not Uploaded'}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Fee summary block */}
            <div style={{
              padding: '1.25rem',
              border: '1px solid var(--primary-light)',
              borderRadius: 'var(--radius-lg)',
              backgroundColor: 'var(--primary-light)',
              color: 'var(--primary)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>Total Fee to Pay / মোট পরিশোধযোগ্য ফি</span>
                <p style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>{parseFloat(service.fee_amount) > 0 ? `${service.fee_amount} BDT` : 'Free / বিনামূল্যে'}</p>
              </div>
              <span className="badge badge-success" style={{ paddingBlock: '0.375rem' }}>Verify & Pay</span>
            </div>

          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <button type="button" onClick={handlePrevStep} className="btn btn-secondary">Edit Details</button>
            {onSaveDraft && (
              <button 
                type="button" 
                onClick={handleSaveDraft} 
                className="btn btn-secondary"
                style={{ borderColor: 'var(--primary)', color: 'var(--primary)', backgroundColor: 'var(--primary-light)' }}
              >
                Save Draft / খসড়া সংরক্ষণ
              </button>
            )}
            <button 
              type="button" 
              onClick={handleSubmit} 
              className="btn btn-primary" 
              style={{ paddingInline: '2.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <span>Submitting...</span>
              ) : (
                <>
                  <Check size={18} />
                  Confirm & Submit Application
                </>
              )}
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
