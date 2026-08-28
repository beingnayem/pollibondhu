import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  Search as SearchIcon, 
  FileText, 
  Clock, 
  DollarSign, 
  CheckCircle, 
  ExternalLink
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { ServiceFormRenderer } from './ServiceFormRenderer';
import { useAuth } from '../auth/AuthContext';

interface ServiceItem {
  id: string;
  title_en: string;
  title_bn: string;
  fee_amount: string;
  processing_time: string | null;
  fields: any[];
  document_requirements: any[];
}

export function ServicesDirectory() {
  const [searchVal, setSearchVal] = useState('');
  const [activeForm, setActiveForm] = useState<ServiceItem | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const { user } = useAuth();

  const handleSaveDraft = (values: Record<string, any>) => {
    if (!user || !activeForm) return;
    const draftsKey = `pb_drafts_${user.id}`;
    const existingDraftsJson = localStorage.getItem(draftsKey);
    let drafts: any[] = [];
    if (existingDraftsJson) {
      try {
        drafts = JSON.parse(existingDraftsJson);
      } catch (e) {
        drafts = [];
      }
    }
    const existingDraftIdx = drafts.findIndex(d => d.serviceId === activeForm.id);
    const draftData = {
      id: existingDraftIdx >= 0 ? drafts[existingDraftIdx].id : `draft_${Date.now()}`,
      userId: user.id,
      serviceId: activeForm.id,
      serviceTitleEn: activeForm.title_en,
      serviceTitleBn: activeForm.title_bn,
      feeAmount: activeForm.fee_amount,
      processingTime: activeForm.processing_time,
      formValues: values,
      updatedAt: new Date().toISOString(),
      serviceSchema: activeForm
    };
    if (existingDraftIdx >= 0) {
      drafts[existingDraftIdx] = draftData;
    } else {
      drafts.push(draftData);
    }
    localStorage.setItem(draftsKey, JSON.stringify(drafts));
  };

  // Fetch active union services
  const { data: services, isLoading, error } = useQuery<ServiceItem[]>({
    queryKey: ['active-services'],
    queryFn: () => apiClient.get<ServiceItem[]>('/services'),
    refetchInterval: 30000
  });

  const filteredServices = (services || []).filter(item => {
    return (
      item.title_en.toLowerCase().includes(searchVal.toLowerCase()) ||
      item.title_bn.toLowerCase().includes(searchVal.toLowerCase())
    );
  });

  if (activeForm) {
    return (
      <div className="container" style={{ paddingBlock: '2rem' }}>
        <ServiceFormRenderer 
          service={activeForm} 
          onBack={() => setActiveForm(null)}
          onSaveDraft={handleSaveDraft}
          onSuccess={() => {
            if (user) {
              const draftsKey = `pb_drafts_${user.id}`;
              const existingDraftsJson = localStorage.getItem(draftsKey);
              if (existingDraftsJson) {
                try {
                  const drafts = JSON.parse(existingDraftsJson);
                  const updatedDrafts = drafts.filter((d: any) => d.serviceId !== activeForm.id);
                  localStorage.setItem(draftsKey, JSON.stringify(updatedDrafts));
                } catch (e) {}
              }
            }
            setActiveForm(null);
            setShowSuccess(true);
          }}
        />
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingBlock: '3rem' }}>
      
      {showSuccess && (
        <div className="card" style={{
          padding: '2rem',
          border: '1px solid var(--success)',
          backgroundColor: 'var(--success-light)',
          textAlign: 'center',
          marginBottom: '2rem',
          maxWidth: '600px',
          marginInline: 'auto'
        }}>
          <CheckCircle size={48} style={{ color: 'var(--success)', marginBottom: '1rem' }} />
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 0.5rem' }}>Application Submitted / আবেদন সম্পন্ন হয়েছে</h3>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
            Your application was registered successfully. You can track progress and MFS transactions on the tracking panel.
          </p>
          <button onClick={() => setShowSuccess(false)} className="btn btn-primary">
            Dismiss / ঠিক আছে
          </button>
        </div>
      )}

      {/* Directory Title Banner */}
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <h2 style={{ fontSize: '2.25rem', fontWeight: 800, margin: 0, fontFamily: 'var(--font-heading)' }}>
          Citizen Service Directory
        </h2>
        <p style={{ fontSize: '1.125rem', color: 'var(--text-secondary)', margin: '0.5rem 0 2rem' }}>
          ইউনিয়ন পরিষদ নাগরিক সেবা ডিরেক্টরি
        </p>

        {/* Directory Search */}
        <div style={{ maxWidth: '500px', marginInline: 'auto', position: 'relative' }}>
          <span style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }}>
            <SearchIcon size={18} />
          </span>
          <input 
            type="text"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            placeholder="Search service title... / সেবা খুঁজুন..."
            className="input-field"
            style={{ paddingLeft: '2.75rem', borderRadius: 'var(--radius-lg)' }}
          />
        </div>
      </div>

      {isLoading && (
        <div style={{ textAlign: 'center', padding: '4rem 0' }}>
          <div className="spinner" style={{ marginInline: 'auto', marginBottom: '1rem' }} />
          <p style={{ color: 'var(--text-tertiary)' }}>Loading active services directory...</p>
        </div>
      )}

      {error && (
        <div className="card" style={{
          padding: '2rem',
          backgroundColor: 'var(--danger-light)',
          color: 'var(--danger)',
          textAlign: 'center',
          maxWidth: '600px',
          marginInline: 'auto',
          border: '1px solid rgba(239, 68, 68, 0.2)'
        }}>
          <p>Failed to load union services. Please ensure your session is active and try again.</p>
        </div>
      )}

      {services && filteredServices.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem 0', border: '1px solid var(--surface-border)', maxWidth: '600px', marginInline: 'auto' }}>
          <FileText size={36} style={{ color: 'var(--text-tertiary)', marginBottom: '0.5rem', opacity: 0.5 }} />
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>No matching active services offered by the Union Parishad.</p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '2rem'
        }}>
          {filteredServices.map((service) => (
            <div key={service.id} className="card" style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              border: '1px solid var(--surface-border)',
              padding: '1.75rem',
              backgroundColor: 'var(--surface)',
              transition: 'all var(--transition-fast)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-4px)';
              e.currentTarget.style.boxShadow = 'var(--shadow-lg)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
            >
              <div>
                <div style={{
                  padding: '0.5rem',
                  backgroundColor: 'var(--primary-light)',
                  color: 'var(--primary)',
                  borderRadius: 'var(--radius-md)',
                  width: 'fit-content',
                  marginBottom: '1rem'
                }}>
                  <FileText size={20} />
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>{service.title_en}</h3>
                <h4 style={{ fontSize: '1.125rem', fontWeight: 700, margin: '0.125rem 0 1rem', color: 'var(--primary)' }}>{service.title_bn}</h4>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                    <DollarSign size={14} />
                    <span><strong>Fee / ফি:</strong> {parseFloat(service.fee_amount) > 0 ? `${service.fee_amount} BDT` : 'Free / বিনামূল্যে'}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                    <Clock size={14} />
                    <span><strong>Processing / সময়সীমা:</strong> {service.processing_time || 'Instant / তাৎক্ষণিক'}</span>
                  </div>
                </div>
              </div>

              <button 
                onClick={() => setActiveForm(service)}
                className="btn btn-primary"
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
              >
                <span>Apply Now / আবেদন করুন</span>
                <ExternalLink size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
