import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { 
  BarChart3, 
  Plus, 
  Search as SearchIcon, 
  Trash2, 
  Clock, 
  Check, 
  X,
  FileText,
  Calendar,
  Eye,
  Info,
  ChevronDown
} from 'lucide-react';
import { Modal } from './Modal';
import { Drawer } from './Drawer';
import { Pagination } from './Pagination';

interface SurveyOption {
  id?: string;
  option_text_en: string;
  option_text_bn: string;
}

interface SurveyQuestion {
  id?: string;
  question_text_en: string;
  question_text_bn: string;
  options: SurveyOption[];
}

interface Survey {
  id: string;
  title_en: string;
  title_bn: string;
  description_en: string;
  description_bn: string;
  is_active: boolean;
  expires_at: string | null;
  created_at: string;
  response_count: number;
}

interface OptionAnalytics {
  option_id: string;
  option_text_en: string;
  option_text_bn: string;
  votes_count: number;
  percentage: number;
}

interface QuestionAnalytics {
  question_id: string;
  question_text_en: string;
  question_text_bn: string;
  total_responses: number;
  options: OptionAnalytics[];
}

interface SurveyAnalytics {
  survey_id: string;
  title_en: string;
  title_bn: string;
  total_submissions: number;
  questions: QuestionAnalytics[];
}

export function SurveyManagement() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSurveyAnalytics, setSelectedSurveyAnalytics] = useState<Survey | null>(null);

  // Form states
  const [titleEn, setTitleEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [descEn, setDescEn] = useState('');
  const [descBn, setDescBn] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Nested creation helper state
  const [questions, setQuestions] = useState<SurveyQuestion[]>([
    {
      question_text_en: '',
      question_text_bn: '',
      options: [
        { option_text_en: 'Yes / Agree', option_text_bn: 'হ্যাঁ / একমত' },
        { option_text_en: 'No / Disagree', option_text_bn: 'না / দ্বিমত' }
      ]
    }
  ]);

  // Fetch Surveys
  const { data: surveys = [], isLoading } = useQuery<Survey[]>({
    queryKey: ['admin-surveys'],
    queryFn: () => apiClient.get<Survey[]>('/surveys')
  });

  // Fetch analytics for selected survey in drawer
  const { data: analytics = null, isLoading: analyticsLoading } = useQuery<SurveyAnalytics>({
    queryKey: ['admin-survey-analytics', selectedSurveyAnalytics?.id],
    queryFn: () => apiClient.get<SurveyAnalytics>(`/surveys/${selectedSurveyAnalytics?.id}/analytics`),
    enabled: !!selectedSurveyAnalytics?.id
  });

  // Mutations
  const createMutation = useMutation({
    mutationFn: (payload: any) => apiClient.post('/surveys', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-surveys'] });
      setIsModalOpen(false);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Failed to establish survey.');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/surveys/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-surveys'] });
    }
  });

  const handleAddQuestion = () => {
    setQuestions([
      ...questions,
      {
        question_text_en: '',
        question_text_bn: '',
        options: [
          { option_text_en: 'Yes / Agree', option_text_bn: 'হ্যাঁ / একমত' },
          { option_text_en: 'No / Disagree', option_text_bn: 'না / দ্বিমত' }
        ]
      }
    ]);
  };

  const handleRemoveQuestion = (idx: number) => {
    if (questions.length <= 1) return;
    setQuestions(questions.filter((_, i) => i !== idx));
  };

  const handleAddOption = (qIdx: number) => {
    const updated = [...questions];
    updated[qIdx].options.push({ option_text_en: '', option_text_bn: '' });
    setQuestions(updated);
  };

  const handleRemoveOption = (qIdx: number, oIdx: number) => {
    const updated = [...questions];
    if (updated[qIdx].options.length <= 2) return;
    updated[qIdx].options = updated[qIdx].options.filter((_, i) => i !== oIdx);
    setQuestions(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleEn.trim() || !titleBn.trim()) {
      setErrorMsg('Please enter survey titles.');
      return;
    }

    // Verify all questions have names and at least 2 options filled
    for (let q of questions) {
      if (!q.question_text_en.trim() || !q.question_text_bn.trim()) {
        setErrorMsg('Please specify text for all questions.');
        return;
      }
      for (let o of q.options) {
        if (!o.option_text_en.trim() || !o.option_text_bn.trim()) {
          setErrorMsg('Please specify text for all choices/options.');
          return;
        }
      }
    }

    const payload = {
      title_en: titleEn.trim(),
      title_bn: titleBn.trim(),
      description_en: descEn.trim() || 'Survey feedback query.',
      description_bn: descBn.trim() || 'জরিপ প্রতিক্রিয়া জিজ্ঞাসা।',
      expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
      is_active: isActive,
      questions: questions.map(q => ({
        question_text_en: q.question_text_en.trim(),
        question_text_bn: q.question_text_bn.trim(),
        options: q.options.map(o => ({
          option_text_en: o.option_text_en.trim(),
          option_text_bn: o.option_text_bn.trim()
        }))
      }))
    };

    createMutation.mutate(payload);
  };

  const handleDelete = (id: string, title: string) => {
    if (window.confirm(`Are you sure you want to remove the survey "${title}"? All submitted answers will be deleted.`)) {
      deleteMutation.mutate(id);
    }
  };

  const openCreateModal = () => {
    setTitleEn('');
    setTitleBn('');
    setDescEn('');
    setDescBn('');
    setExpiresAt('');
    setIsActive(true);
    setErrorMsg('');
    setQuestions([
      {
        question_text_en: '',
        question_text_bn: '',
        options: [
          { option_text_en: 'Yes / Agree', option_text_bn: 'হ্যাঁ / একমত' },
          { option_text_en: 'No / Disagree', option_text_bn: 'না / দ্বিমত' }
        ]
      }
    ]);
    setIsModalOpen(true);
  };

  const filteredSurveys = surveys.filter(s => 
    s.title_en.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.title_bn.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const totalPages = Math.max(1, Math.ceil(filteredSurveys.length / itemsPerPage));
  const paginatedSurveys = filteredSurveys.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, fontFamily: 'var(--font-heading)' }}>
            Survey & Poll Management
          </h2>
          <p style={{ color: 'var(--text-secondary)', margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>
            Publish feedback surveys, citizen opinion polls, and review result analytic summaries.
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Plus size={18} /> Establish Survey
        </button>
      </div>

      {/* Filter */}
      <div className="card" style={{ padding: '1rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', backgroundColor: 'var(--surface)', border: '1px solid var(--surface-border)' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '280px' }}>
          <SearchIcon size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input 
            type="text" 
            placeholder="Search by survey title..." 
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="form-control"
            style={{ paddingLeft: '2.5rem', width: '100%', fontSize: '0.875rem' }}
          />
        </div>
      </div>

      {/* Surveys grid */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '4rem' }}>
          <div className="spinner" style={{ marginInline: 'auto', marginBottom: '1rem' }} />
          <p style={{ color: 'var(--text-secondary)' }}>Loading surveys directory...</p>
        </div>
      ) : filteredSurveys.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem', border: '1px dashed var(--surface-border)' }}>
          <FileText size={48} style={{ color: 'var(--text-tertiary)', marginBottom: '1rem', opacity: 0.6 }} />
          <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.1rem', fontWeight: 750 }}>No Surveys Established</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', maxWidth: '400px', marginInline: 'auto' }}>
            No surveys registered match your filters. Click "Establish Survey" to create one.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.5rem' }}>
          {paginatedSurveys.map(s => {
            const expDate = s.expires_at ? new Date(s.expires_at).toLocaleDateString() : 'Never expires';
            return (
              <div 
                key={s.id} 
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
                      📊 {s.response_count} Participated
                    </span>
                    {!s.is_active && (
                      <span className="badge badge-danger" style={{ fontSize: '0.65rem' }}>Inactive</span>
                    )}
                  </div>

                  <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>{s.title_en}</h3>
                  <h4 style={{ margin: '0.15rem 0 0.75rem 0', fontSize: '0.95rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{s.title_bn}</h4>
                  
                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.45, margin: '0 0 1rem 0' }}>
                    {s.description_en}
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Calendar size={13} style={{ color: 'var(--text-tertiary)' }} />
                      <span>Expires: {expDate}</span>
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: '0.5rem', borderTop: '1px solid var(--background)', paddingTop: '0.75rem' }}>
                  <button 
                    className="btn btn-secondary" 
                    onClick={() => setSelectedSurveyAnalytics(s)}
                    style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', fontSize: '0.75rem', paddingBlock: '0.375rem' }}
                  >
                    <BarChart3 size={13} /> View Analytics
                  </button>
                  <button 
                    className="btn btn-ghost" 
                    onClick={() => handleDelete(s.id, s.title_en)}
                    style={{ color: 'var(--danger)', padding: '0.375rem', minWidth: '32px' }}
                    title="Delete Survey"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!isLoading && filteredSurveys.length > 0 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={filteredSurveys.length}
          itemsPerPage={itemsPerPage}
        />
      )}

      {/* Editor Modal */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title="Establish Survey Feedback Form"
        width="650px"
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxHeight: '75vh', overflowY: 'auto', paddingRight: '0.5rem' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Survey Title (English) *</label>
              <input 
                type="text" 
                value={titleEn} 
                onChange={(e) => setTitleEn(e.target.value)} 
                className="form-control" 
                required 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Survey Title (Bangla) *</label>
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
              rows={2} 
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description (Bangla)</label>
            <textarea 
              value={descBn} 
              onChange={(e) => setDescBn(e.target.value)} 
              className="form-control" 
              rows={2} 
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Expiration Date & Time (Optional)</label>
              <input 
                type="datetime-local" 
                value={expiresAt} 
                onChange={(e) => setExpiresAt(e.target.value)} 
                className="form-control" 
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1.75rem' }}>
              <input 
                type="checkbox" 
                id="survey_is_active"
                checked={isActive} 
                onChange={(e) => setIsActive(e.target.checked)} 
                style={{ width: '16px', height: '16px', cursor: 'pointer' }}
              />
              <label htmlFor="survey_is_active" style={{ fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer' }}>
                Publish active immediately
              </label>
            </div>
          </div>

          {/* Nested Questions builder block */}
          <div style={{ borderTop: '1px solid var(--surface-border)', paddingTop: '1.25rem', marginTop: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>Survey Questions ({questions.length})</h4>
              <button type="button" className="btn btn-secondary" onClick={handleAddQuestion} style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <Plus size={14} /> Add Question
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {questions.map((q, qIdx) => (
                <div key={qIdx} className="card" style={{ padding: '1rem', backgroundColor: 'var(--surface-light)', border: '1px solid var(--surface-border)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <span style={{ fontSize: '0.8125rem', fontWeight: 800, color: 'var(--primary)' }}>Question #{qIdx + 1}</span>
                    {questions.length > 1 && (
                      <button type="button" className="btn btn-ghost" onClick={() => handleRemoveQuestion(qIdx)} style={{ color: 'var(--danger)', padding: '0.2rem', fontSize: '0.75rem' }}>
                        Remove
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label className="form-label" style={{ fontSize: '0.75rem' }}>Question (English) *</label>
                      <input 
                        type="text" 
                        value={q.question_text_en} 
                        onChange={(e) => {
                          const updated = [...questions];
                          updated[qIdx].question_text_en = e.target.value;
                          setQuestions(updated);
                        }} 
                        className="form-control" 
                        required 
                      />
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '0.75rem' }}>Question (Bangla) *</label>
                      <input 
                        type="text" 
                        value={q.question_text_bn} 
                        onChange={(e) => {
                          const updated = [...questions];
                          updated[qIdx].question_text_bn = e.target.value;
                          setQuestions(updated);
                        }} 
                        className="form-control" 
                        required 
                      />
                    </div>
                  </div>

                  {/* Options nested listing */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Choices / Options</span>
                      <button type="button" className="btn btn-ghost" onClick={() => handleAddOption(qIdx)} style={{ fontSize: '0.7rem', padding: '0.1rem 0.3rem', color: 'var(--primary)' }}>
                        + Add Choice
                      </button>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      {q.options.map((opt, oIdx) => (
                        <div key={oIdx} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          <input 
                            type="text" 
                            value={opt.option_text_en} 
                            placeholder={`Choice ${oIdx + 1} (English)`}
                            onChange={(e) => {
                              const updated = [...questions];
                              updated[qIdx].options[oIdx].option_text_en = e.target.value;
                              setQuestions(updated);
                            }}
                            className="form-control"
                            style={{ fontSize: '0.75rem', paddingBlock: '0.25rem' }}
                            required
                          />
                          <input 
                            type="text" 
                            value={opt.option_text_bn} 
                            placeholder={`Choice ${oIdx + 1} (Bangla)`}
                            onChange={(e) => {
                              const updated = [...questions];
                              updated[qIdx].options[oIdx].option_text_bn = e.target.value;
                              setQuestions(updated);
                            }}
                            className="form-control"
                            style={{ fontSize: '0.75rem', paddingBlock: '0.25rem' }}
                            required
                          />
                          {q.options.length > 2 && (
                            <button type="button" className="btn btn-ghost" onClick={() => handleRemoveOption(qIdx, oIdx)} style={{ color: 'var(--danger)', padding: '0.2rem' }}>
                              <X size={14} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              ))}
            </div>
          </div>

          {errorMsg && (
            <p style={{ color: 'var(--danger)', fontSize: '0.8125rem', margin: 0 }}>
              ⚠️ {errorMsg}
            </p>
          )}

          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1rem', borderTop: '1px solid var(--surface-border)', paddingTop: '1rem' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Establish Survey
            </button>
          </div>

        </form>
      </Modal>

      {/* Survey Analytics Drawer */}
      <Drawer
        isOpen={selectedSurveyAnalytics !== null}
        onClose={() => setSelectedSurveyAnalytics(null)}
        title={selectedSurveyAnalytics ? `Feedback Analytics: ${selectedSurveyAnalytics.title_en}` : 'Survey Feedback Analytics'}
      >
        <div style={{ padding: '1.25rem 1rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          <div style={{ padding: '1rem', backgroundColor: 'var(--surface-light)', borderRadius: 'var(--radius-md)', border: '1px solid var(--surface-border)', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <BarChart3 size={20} style={{ color: 'var(--primary)', flexShrink: 0 }} />
            <div>
              <h4 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 800 }}>Total Participation Summary</h4>
              <p style={{ fontSize: '0.75rem', margin: '0.1rem 0 0 0', color: 'var(--text-secondary)' }}>
                <strong>{analytics?.total_submissions || 0}</strong> unique citizens voted.
              </p>
            </div>
          </div>

          {analyticsLoading ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}>
              <div className="spinner" style={{ marginInline: 'auto' }} />
            </div>
          ) : !analytics ? (
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', textAlign: 'center' }}>
              No analytics reports generated.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              {analytics.questions.map((q, qIdx) => (
                <div key={q.question_id} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <h4 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    Q{qIdx + 1}. {q.question_text_en} ({q.question_text_bn})
                  </h4>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {q.options.map(opt => (
                      <div key={opt.option_id} style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          <span>{opt.option_text_en} ({opt.option_text_bn})</span>
                          <span><strong>{opt.percentage}%</strong> ({opt.votes_count} votes)</span>
                        </div>
                        {/* Progress Bar representation */}
                        <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--background)', borderRadius: '999px', overflow: 'hidden' }}>
                          <div 
                            style={{ 
                              width: `${opt.percentage}%`, 
                              height: '100%', 
                              backgroundColor: 'var(--primary)', 
                              borderRadius: '999px',
                              transition: 'width 0.5s ease-out'
                            }} 
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                </div>
              ))}
            </div>
          )}

        </div>
      </Drawer>
    </div>
  );
}
