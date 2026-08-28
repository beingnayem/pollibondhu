import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { Drawer } from '../admin/Drawer';
import { 
  Megaphone, 
  Calendar, 
  ArrowRight, 
  Info 
} from 'lucide-react';

interface Announcement {
  id: string;
  title_en: string;
  title_bn: string;
  content_en: string;
  content_bn: string;
  status: string;
  target_type: 'All' | 'Ward' | 'Group';
  target_value: string | null;
  scheduled_at: string | null;
  expires_at: string | null;
  created_at: string;
}

export function CitizenAnnouncements() {
  const [selectedAnn, setSelectedAnn] = useState<Announcement | null>(null);

  // Fetch active bulletins matching current citizen profile
  const { data: bulletins = [], isLoading } = useQuery<Announcement[]>({
    queryKey: ['active-announcements'],
    queryFn: () => apiClient.get<Announcement[]>('/announcements/active'),
    refetchInterval: 30000 // Poll every 30s
  });

  if (isLoading) {
    return (
      <div style={{ display: 'flex', gap: '1rem', overflowX: 'auto', paddingBottom: '1rem' }}>
        {[1, 2].map((i) => (
          <div key={i} className="card animate-pulse" style={{ minWidth: '280px', height: '140px', backgroundColor: 'var(--surface-dark)' }} />
        ))}
      </div>
    );
  }

  if (bulletins.length === 0) {
    return null; // Don't clutter landing dashboard if no notifications exist
  }

  const isUrgent = (ann: Announcement) => {
    return ann.target_type === 'Ward'; // Ward specific alerts are treated as urgent/gold
  };

  return (
    <div style={{ marginBottom: '3rem' }}>
      <h3 style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: '0.5rem', 
        fontSize: '1.25rem', 
        fontWeight: 800, 
        marginBottom: '1rem',
        fontFamily: 'var(--font-heading)'
      }}>
        <Megaphone size={20} style={{ color: 'var(--primary)' }} />
        Union Bulletins & Board / ইউনিয়ন নোটিশ বোর্ড
      </h3>

      <div style={{ 
        display: 'flex', 
        gap: '1.5rem', 
        overflowX: 'auto', 
        paddingBottom: '1rem',
        scrollbarWidth: 'thin'
      }}>
        {bulletins.map((ann) => {
          const urgent = isUrgent(ann);
          return (
            <div 
              key={ann.id} 
              onClick={() => setSelectedAnn(ann)}
              className="card" 
              style={{ 
                minWidth: '300px', 
                maxWidth: '340px',
                flex: '0 0 auto',
                cursor: 'pointer',
                border: urgent ? '1.5px solid var(--warning)' : '1px solid var(--surface-border)',
                backgroundColor: urgent ? 'rgba(245, 158, 11, 0.01)' : 'var(--surface)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                boxShadow: 'var(--shadow-sm)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = 'var(--shadow-md)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
              }}
            >
              {/* Badge & Target info */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <span style={{ 
                    fontSize: '0.6875rem', 
                    fontWeight: 700, 
                    textTransform: 'uppercase',
                    color: urgent ? 'var(--warning-dark)' : 'var(--primary)',
                    backgroundColor: urgent ? 'var(--warning-light)' : 'var(--primary-light)',
                    padding: '0.25rem 0.5rem',
                    borderRadius: 'var(--radius-sm)'
                  }}>
                    {urgent ? '⚠️ Local Alert' : '📢 Notice'}
                  </span>
                  
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Calendar size={12} />
                    {new Date(ann.created_at).toLocaleDateString()}
                  </span>
                </div>

                <h4 style={{ 
                  fontSize: '1rem', 
                  fontWeight: 700, 
                  margin: '0 0 0.25rem',
                  lineHeight: '1.4',
                  color: 'var(--text-primary)'
                }}>
                  {ann.title_en}
                </h4>
                <p style={{ 
                  fontSize: '0.875rem', 
                  fontWeight: 500, 
                  color: 'var(--text-secondary)',
                  margin: '0 0 1rem'
                }}>
                  {ann.title_bn}
                </p>
              </div>

              {/* Read button */}
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '0.25rem', 
                fontSize: '0.8125rem', 
                fontWeight: 600, 
                color: urgent ? 'var(--warning-dark)' : 'var(--primary)' 
              }}>
                Read Bulletin / বিস্তারিত দেখুন <ArrowRight size={14} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Slide-over Detail Drawer */}
      <Drawer
        isOpen={!!selectedAnn}
        onClose={() => setSelectedAnn(null)}
        title="Union Parishad Notice / ইউনিয়ন পরিষদ নোটিশ"
        width="460px"
      >
        {selectedAnn && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Header info */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', borderBottom: '1px solid var(--surface-border)', paddingBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                {selectedAnn.title_en}
              </h3>
              <h4 style={{ fontSize: '1.0625rem', fontWeight: 600, color: 'var(--text-secondary)', margin: 0 }}>
                {selectedAnn.title_bn}
              </h4>
              
              <div style={{ display: 'flex', gap: '1rem', fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.5rem' }}>
                <span>Date: {new Date(selectedAnn.created_at).toLocaleDateString()}</span>
                <span>Target: {selectedAnn.target_type === 'All' ? 'All Citizens' : selectedAnn.target_type === 'Ward' ? `Ward ${selectedAnn.target_value}` : `Group: ${selectedAnn.target_value}`}</span>
              </div>
            </div>

            {/* English Content */}
            <div style={{ 
              backgroundColor: 'var(--background)',
              padding: '1.25rem',
              borderRadius: 'var(--radius-md)',
              borderLeft: isUrgent(selectedAnn) ? '4px solid var(--warning)' : '4px solid var(--primary)'
            }}>
              <h5 style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)', margin: '0 0 0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <Info size={12} /> Notice Details (English)
              </h5>
              <p style={{ margin: 0, fontSize: '0.9375rem', lineHeight: '1.6', color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>
                {selectedAnn.content_en}
              </p>
            </div>

            {/* Bangla Content */}
            <div style={{ 
              backgroundColor: 'var(--background)',
              padding: '1.25rem',
              borderRadius: 'var(--radius-md)',
              borderLeft: isUrgent(selectedAnn) ? '4px solid var(--warning)' : '4px solid var(--primary)'
            }}>
              <h5 style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)', margin: '0 0 0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <Info size={12} /> নোটিশের বিবরণ (বাংলা)
              </h5>
              <p style={{ margin: 0, fontSize: '0.9375rem', lineHeight: '1.6', color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>
                {selectedAnn.content_bn}
              </p>
            </div>

            <button 
              onClick={() => setSelectedAnn(null)} 
              className="btn btn-secondary" 
              style={{ width: '100%', paddingBlock: '0.75rem', marginTop: '1rem' }}
            >
              Close notice / বন্ধ করুন
            </button>
          </div>
        )}
      </Drawer>
    </div>
  );
}
