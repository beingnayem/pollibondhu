import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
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
import { useLanguage } from '../common';
import { Pagination } from '../admin/Pagination';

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
  const [currentPage, setCurrentPage] = useState(1);
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const itemsPerPage = 8;

  const handleApply = (service: ServiceItem) => {
    if (!user) {
      navigate('/login', { state: { from: { pathname: '/services' } } });
      return;
    }
    setActiveForm(service);
  };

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
  const totalPages = Math.max(1, Math.ceil(filteredServices.length / itemsPerPage));
  const paginatedServices = filteredServices.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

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
    <div className="container services-page" style={{ paddingBlock: '3rem' }}>
      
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
          {t('services.title')}
        </h2>
        <p style={{ fontSize: '1.125rem', color: 'var(--text-secondary)', margin: '0.5rem 0 2rem' }}>
          {t('services.subtitle')}
        </p>

        {/* Directory Search */}
        <div style={{ maxWidth: '500px', marginInline: 'auto', position: 'relative' }}>
          <span style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }}>
            <SearchIcon size={18} />
          </span>
          <input 
            type="text"
            value={searchVal}
            onChange={(e) => { setSearchVal(e.target.value); setCurrentPage(1); }}
            placeholder={t('services.searchPlaceholder')}
            className="input-field"
            style={{ paddingLeft: '2.75rem', borderRadius: 'var(--radius-lg)' }}
          />
        </div>
      </div>

      {isLoading && (
        <div style={{ textAlign: 'center', padding: '4rem 0' }}>
          <div className="spinner" style={{ marginInline: 'auto', marginBottom: '1rem' }} />
          <p style={{ color: 'var(--text-tertiary)' }}>{t('services.loading')}</p>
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
          <p>{t('services.loadError')}</p>
        </div>
      )}

      {services && filteredServices.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem 0', border: '1px solid var(--surface-border)', maxWidth: '600px', marginInline: 'auto' }}>
          <FileText size={36} style={{ color: 'var(--text-tertiary)', marginBottom: '0.5rem', opacity: 0.5 }} />
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{t('services.noResults')}</p>
        </div>
      ) : (
        <div className="service-grid" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 360px))',
          justifyContent: 'start',
          gap: '1.25rem'
        }}>
          {paginatedServices.map((service) => (
            <div key={service.id} className="card service-card" style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              border: '1px solid var(--surface-border)',
              padding: '1.25rem',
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
                  padding: '0.45rem',
                  backgroundColor: 'var(--primary-light)',
                  color: 'var(--primary)',
                  borderRadius: 'var(--radius-md)',
                  width: 'fit-content',
                  marginBottom: '0.75rem'
                }}>
                  <FileText size={20} />
                </div>
                <h3 className="service-card-title" style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>{service.title_en}</h3>
                <h4 className="service-card-title-bn" style={{ fontSize: '1rem', fontWeight: 700, margin: '0.125rem 0 0.75rem', color: 'var(--primary)' }}>{service.title_bn}</h4>
                
                <div className="service-card-meta" style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                    <DollarSign size={14} />
                    <span><strong>{t('services.feeLabel')}</strong> {parseFloat(service.fee_amount) > 0 ? `${service.fee_amount} BDT` : t('services.free')}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                    <Clock size={14} />
                    <span><strong>{t('services.processingLabel')}</strong> {service.processing_time || t('services.instant')}</span>
                  </div>
                </div>
              </div>

              <button 
                onClick={() => handleApply(service)}
                className="btn btn-primary"
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
              >
                <span>{t('services.applyNow')}</span>
                <ExternalLink size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {filteredServices.length > 0 && (
        <div style={{ marginTop: '2rem' }}>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={filteredServices.length}
            itemsPerPage={itemsPerPage}
          />
        </div>
      )}

    </div>
  );
}
