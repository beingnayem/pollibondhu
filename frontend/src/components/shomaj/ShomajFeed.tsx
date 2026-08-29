import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { PostCard } from './PostCard';
import { PageLayout } from '../layout/PageLayout';
import { 
  MessageSquare, 
  Plus, 
  Image as ImageIcon, 
  X, 
  AlertTriangle, 
  ChevronLeft, 
  ChevronRight, 
  Loader2 
} from 'lucide-react';
import { Drawer } from '../admin/Drawer';
import { Modal } from '../admin/Modal';
import { useLanguage } from '../common';

interface FeedItem {
  id: string;
  ward_number: number;
  content: string;
  category: string;
  media_url: string | null;
  is_hidden: boolean;
  created_at: string;
  author: {
    id: string;
    name: string;
    role: string;
    avatar_url: string | null;
  };
}

interface FeedResponse {
  items: FeedItem[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

const CATEGORIES = ['All', 'General', 'Help', 'Alert', 'Event', 'Notice'];

export function ShomajFeed() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedWard, setSelectedWard] = useState<number | 'All'>('All');
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Form State
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('General');
  const [wardNumber, setWardNumber] = useState(1);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Comments Drawer and Report Modal states
  const [activeCommentPostId, setActiveCommentPostId] = useState<string | null>(null);
  const [activeReportPostId, setActiveReportPostId] = useState<string | null>(null);
  const [newCommentContent, setNewCommentContent] = useState('');
  const [replyingToCommentId, setReplyingToCommentId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('Spam');
  const [reportDetails, setReportDetails] = useState('');
  const [reportError, setReportError] = useState('');
  const [reportSuccess, setReportSuccess] = useState(false);

  // Fetch comments for active post
  const { data: comments = [], isLoading: isCommentsLoading, refetch: refetchComments } = useQuery<any[]>({
    queryKey: ['shomaj-comments', activeCommentPostId],
    queryFn: () => apiClient.get(`/shomaj/posts/${activeCommentPostId}/comments`),
    enabled: !!activeCommentPostId,
  });

  // Get current user details from profile query (for block action protection check)
  const { data: userProfile } = useQuery<any>({
    queryKey: ['profile'],
    queryFn: () => apiClient.get('/profile'),
  });

  const currentUserId = userProfile?.id;
  const currentUserRole = userProfile?.role;
  const isStaff = currentUserRole && ['SuperAdmin', 'UnionAdmin', 'Moderator'].includes(currentUserRole);

  // Fetch Feed
  const { data, isLoading, isError, refetch } = useQuery<FeedResponse>({
    queryKey: ['shomaj-feed', selectedCategory, selectedWard, page],
    queryFn: async () => {
      let url = `/shomaj/posts?page=${page}&limit=5`;
      if (selectedCategory !== 'All') {
        url += `&category=${selectedCategory}`;
      }
      if (selectedWard !== 'All') {
        url += `&ward_number=${selectedWard}`;
      }
      return apiClient.get(url);
    },
  });

  // Create Post Mutation
  const createPostMutation = useMutation({
    mutationFn: (payload: any) => apiClient.post('/shomaj/posts', payload),
    onSuccess: async (newPost: any) => {
      // If there is an image to upload, upload it to the post
      if (mediaFile) {
        const formData = new FormData();
        formData.append('file', mediaFile);
        try {
          await fetch(`/api/v1/shomaj/posts/${newPost.id}/media`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('access_token') || ''}`,
            },
            body: formData,
          });
        } catch (err) {
          console.error('Failed uploading media', err);
        }
      }
      queryClient.invalidateQueries({ queryKey: ['shomaj-feed'] });
      resetForm();
      setIsCreateOpen(false);
    },
    onError: (err: any) => {
      setFormError(err.message || 'Failed to submit discussion thread.');
      setIsSubmitting(false);
    },
  });

  const resetForm = () => {
    setContent('');
    setCategory('General');
    setWardNumber(1);
    setMediaFile(null);
    setMediaPreview(null);
    setFormError('');
    setIsSubmitting(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 5 * 1024 * 1024) {
        setFormError('Attachment exceeds the 5MB file size limit.');
        return;
      }
      setMediaFile(file);
      setMediaPreview(URL.createObjectURL(file));
      setFormError('');
    }
  };

  const removeAttachment = () => {
    setMediaFile(null);
    setMediaPreview(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      setFormError('Discussion body content cannot be empty.');
      return;
    }
    setFormError('');
    setIsSubmitting(true);
    createPostMutation.mutate({
      ward_number: wardNumber,
      content,
      category,
    });
  };

  // Real Likes Integration
  const handleLikeToggle = async (postId: string, liked: boolean) => {
    try {
      if (liked) {
        await apiClient.post(`/shomaj/posts/${postId}/like`);
      } else {
        await apiClient.delete(`/shomaj/posts/${postId}/like`);
      }
      queryClient.invalidateQueries({ queryKey: ['shomaj-feed'] });
    } catch (err: any) {
      console.error('Failed toggling like', err);
    }
  };

  const handleDelete = (postId: string) => {
    if (window.confirm('Are you sure you want to delete this community post?')) {
      apiClient.delete(`/shomaj/posts/${postId}`)
        .then(() => queryClient.invalidateQueries({ queryKey: ['shomaj-feed'] }))
        .catch((err) => alert(err.message || 'Failed deleting post'));
    }
  };

  // Real Report Post Mutation
  const submitReportMutation = useMutation({
    mutationFn: (payload: { reason: string; details?: string }) =>
      apiClient.post(`/shomaj/posts/${activeReportPostId}/report`, payload),
    onSuccess: () => {
      setReportSuccess(true);
      setReportError('');
      queryClient.invalidateQueries({ queryKey: ['shomaj-feed'] });
      setTimeout(() => {
        setActiveReportPostId(null);
        setReportReason('Spam');
        setReportDetails('');
        setReportSuccess(false);
      }, 1500);
    },
    onError: (err: any) => {
      setReportError(err.message || 'Failed to submit report.');
    }
  });

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitReportMutation.mutate({
      reason: reportReason,
      details: reportDetails.trim() || undefined
    });
  };

  // Real Comments Mutation
  const createCommentMutation = useMutation({
    mutationFn: (payload: { content: string; parent_id?: string | null }) =>
      apiClient.post(`/shomaj/posts/${activeCommentPostId}/comments`, payload),
    onSuccess: () => {
      setNewCommentContent('');
      setReplyingToCommentId(null);
      refetchComments();
      queryClient.invalidateQueries({ queryKey: ['shomaj-feed'] });
    },
    onError: (err: any) => {
      alert(err.message || 'Failed to submit comment');
    }
  });

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentContent.trim()) return;
    createCommentMutation.mutate({
      content: newCommentContent,
      parent_id: replyingToCommentId
    });
  };

  // Recursive Comment Tree Builder
  const renderComment = (comment: any, isReply: boolean = false) => {
    const authorInitials = comment.author.name
      .split(' ')
      .map((n: string) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();

    // Highlight mentions in content (e.g. @0101581195268)
    const contentWithMentions = () => {
      const parts = comment.content.split(/(@\d{11})/g);
      return parts.map((part: string, idx: number) => {
        if (part.match(/^@\d{11}$/)) {
          return (
            <span key={idx} style={{ color: 'var(--primary)', fontWeight: 700, backgroundColor: 'rgba(59,130,246,0.1)', padding: '1px 4px', borderRadius: '3px' }}>
              {part}
            </span>
          );
        }
        return part;
      });
    };

    return (
      <div 
        key={comment.id} 
        style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '0.5rem', 
          padding: '0.75rem', 
          backgroundColor: isReply ? 'var(--background)' : 'var(--surface)', 
          borderLeft: isReply ? '2px solid var(--primary)' : '1px solid var(--surface-border)',
          borderRadius: 'var(--radius-md)',
          marginLeft: isReply ? '1.5rem' : '0',
          marginTop: '0.5rem',
          boxShadow: isReply ? 'none' : 'var(--shadow-sm)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {comment.author.avatar_url ? (
              <img 
                src={comment.author.avatar_url} 
                alt={comment.author.name} 
                style={{ width: '1.75rem', height: '1.75rem', borderRadius: 'var(--radius-full)', objectFit: 'cover' }} 
              />
            ) : (
              <div style={{ 
                width: '1.75rem', 
                height: '1.75rem', 
                borderRadius: 'var(--radius-full)', 
                backgroundColor: 'var(--primary-light)', 
                color: 'var(--primary)', 
                fontSize: '0.75rem', 
                fontWeight: 700, 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center' 
              }}>
                {authorInitials}
              </div>
            )}
            <span style={{ fontWeight: 700, fontSize: '0.8125rem', color: 'var(--text-primary)' }}>{comment.author.name}</span>
            <span style={{ 
              fontSize: '0.65rem', 
              fontWeight: 700, 
              padding: '0.1rem 0.3rem', 
              borderRadius: 'var(--radius-sm)', 
              backgroundColor: 'var(--background)',
              color: 'var(--text-secondary)'
            }}>
              {comment.author.role}
            </span>
          </div>
          <span style={{ fontSize: '0.6875rem', color: 'var(--text-tertiary)' }}>
            {new Date(comment.created_at).toLocaleDateString()}
          </span>
        </div>
        <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>
          {contentWithMentions()}
        </p>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            onClick={() => setReplyingToCommentId(comment.id)}
            style={{ 
              background: 'none', 
              border: 'none', 
              color: 'var(--primary)', 
              fontSize: '0.75rem', 
              fontWeight: 700, 
              cursor: 'pointer', 
              padding: 0 
            }}
          >
            {t('shomaj.reply')}
          </button>
        </div>
        {comment.replies && comment.replies.map((reply: any) => renderComment(reply, true))}
      </div>
    );
  };

  return (
    <PageLayout 
      title={t('shomaj.portal')}
      breadcrumbs={[{ label: t('shomaj.feed'), path: '/shomaj' }]}
    >
      <div style={{ maxWidth: '44rem', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        
        {/* Top Control Bar */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          gap: '1rem',
          flexWrap: 'wrap'
        }}>
          <div className="responsive-filter-row" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>{t('shomaj.filterWard')}:</span>
            <select
              value={selectedWard}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedWard(val === 'All' ? 'All' : Number(val));
                setPage(1);
              }}
              style={{
                padding: '0.375rem 1.5rem 0.375rem 0.75rem',
                border: '1px solid var(--surface-border)',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--surface)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
                outline: 'none',
              }}
            >
              <option value="All">{t('shomaj.allWards')}</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((w) => (
                <option key={w} value={w}>{t('common.ward', { number: w })}</option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setIsCreateOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.375rem',
              padding: '0.5rem 1rem',
              backgroundColor: 'var(--primary)',
              color: '#ffffff',
              border: 'none',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.85rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: 'var(--shadow-sm)',
              transition: 'background-color var(--transition-fast)',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--primary-hover)')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--primary)')}
          >
            <Plus size={16} /> {t('shomaj.newDiscussion')}
          </button>
        </div>

        {/* Categories Pills */}
        <div style={{ 
          display: 'flex', 
          gap: '0.5rem', 
          overflowX: 'auto', 
          paddingBottom: '0.25rem',
          scrollbarWidth: 'none',
        }}>
          {CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => {
                  setSelectedCategory(cat);
                  setPage(1);
                }}
                style={{
                  padding: '0.375rem 0.875rem',
                  borderRadius: 'var(--radius-full)',
                  border: '1px solid',
                  borderColor: isActive ? 'var(--primary)' : 'var(--surface-border)',
                  backgroundColor: isActive ? 'var(--primary-light)' : 'var(--surface)',
                  color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
                  fontSize: '0.825rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all var(--transition-fast)',
                }}
              >
                {t(`shomaj.category.${cat.toLowerCase()}`)}
              </button>
            );
          })}
        </div>

        {/* Create Post Modal / Drawer Overlay */}
        {isCreateOpen && (
          <div className="viewport-modal-overlay" style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '1rem',
          }}>
            <div className="viewport-modal-panel" style={{
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--surface-border)',
              borderRadius: 'var(--radius-lg)',
              boxShadow: 'var(--shadow-lg)',
              width: '100%',
              maxWidth: '32rem',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
              overflow: 'hidden',
            }}>
              {/* Header */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '1rem 1.25rem',
                borderBottom: '1px solid var(--surface-border)',
              }}>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  {t('shomaj.startDiscussion')}
                </h3>
                <button
                  onClick={() => {
                    setIsCreateOpen(false);
                    resetForm();
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    padding: '0.25rem',
                  }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Form Body */}
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
                <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  
                  {formError && (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.75rem',
                      backgroundColor: 'rgba(239, 68, 68, 0.08)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--danger)',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                    }}>
                      <AlertTriangle size={15} />
                      <span>{formError}</span>
                    </div>
                  )}

                  {/* Ward & Category Selectors */}
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                        {t('shomaj.wardNumber')}
                      </label>
                      <select
                        value={wardNumber}
                        onChange={(e) => setWardNumber(Number(e.target.value))}
                        style={{
                          width: '100%',
                          padding: '0.5rem',
                          border: '1px solid var(--surface-border)',
                          borderRadius: 'var(--radius-md)',
                          backgroundColor: 'var(--surface)',
                          color: 'var(--text-primary)',
                          outline: 'none',
                        }}
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((w) => (
                          <option key={w} value={w}>{t('common.ward', { number: w })}</option>
                        ))}
                      </select>
                    </div>

                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                        {t('shomaj.category')}
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '0.5rem',
                          border: '1px solid var(--surface-border)',
                          borderRadius: 'var(--radius-md)',
                          backgroundColor: 'var(--surface)',
                          color: 'var(--text-primary)',
                          outline: 'none',
                        }}
                      >
                        {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                          <option key={c} value={c}>{t(`shomaj.category.${c.toLowerCase()}`)}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Text Content */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      {t('shomaj.mind')}
                    </label>
                    <textarea
                      placeholder={t('shomaj.fullPlaceholder')}
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      maxLength={2000}
                      rows={5}
                      style={{
                        padding: '0.75rem',
                        border: '1px solid var(--surface-border)',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'var(--surface)',
                        color: 'var(--text-primary)',
                        outline: 'none',
                        fontSize: '0.9rem',
                        resize: 'vertical',
                        lineHeight: 1.5,
                      }}
                    />
                    <span style={{ alignSelf: 'flex-end', fontSize: '0.725rem', color: 'var(--text-tertiary)' }}>
                      {t('shomaj.characters', { count: content.length })}
                    </span>
                  </div>

                  {/* Optional Image Upload */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      {t('shomaj.attachment')}
                    </span>
                    
                    {mediaPreview ? (
                      <div style={{ position: 'relative', display: 'flex', width: 'fit-content' }}>
                        <img
                          src={mediaPreview}
                          alt="Attachment Preview"
                          style={{
                            maxWidth: '100%',
                            maxHeight: '10rem',
                            borderRadius: 'var(--radius-md)',
                            border: '1px solid var(--surface-border)',
                          }}
                        />
                        <button
                          type="button"
                          onClick={removeAttachment}
                          style={{
                            position: 'absolute',
                            top: '-0.375rem',
                            right: '-0.375rem',
                            backgroundColor: 'var(--danger)',
                            color: '#ffffff',
                            borderRadius: 'var(--radius-full)',
                            border: 'none',
                            padding: '0.2rem',
                            cursor: 'pointer',
                          }}
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ) : (
                      <label style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '2px dashed var(--surface-border)',
                        borderRadius: 'var(--radius-md)',
                        padding: '1.5rem',
                        cursor: 'pointer',
                        gap: '0.375rem',
                      }}>
                        <ImageIcon size={22} style={{ color: 'var(--text-tertiary)' }} />
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          Click to select an image
                        </span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>
                          PNG, JPG, or GIF (max 5MB)
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          style={{ display: 'none' }}
                        />
                      </label>
                    )}
                  </div>

                </div>

                {/* Footer Buttons */}
                <div style={{
                  padding: '1rem 1.25rem',
                  borderTop: '1px solid var(--surface-border)',
                  backgroundColor: 'var(--background)',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '0.75rem',
                }}>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreateOpen(false);
                      resetForm();
                    }}
                    style={{
                      padding: '0.5rem 1rem',
                      border: '1px solid var(--surface-border)',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--surface)',
                      color: 'var(--text-secondary)',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    style={{
                      padding: '0.5rem 1rem',
                      border: 'none',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--primary)',
                      color: '#ffffff',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.375rem',
                    }}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={15} className="animate-spin" /> Submitting...
                      </>
                    ) : (
                      'Post Thread'
                    )}
                  </button>
                </div>
              </form>

            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {[1, 2, 3].map((n) => (
              <div key={n} style={{
                height: '11rem',
                borderRadius: 'var(--radius-lg)',
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--surface-border)',
                animation: 'pulse 1.5s infinite ease-in-out',
              }} />
            ))}
          </div>
        )}

        {/* Error State */}
        {isError && (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '3rem 1.5rem',
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--surface-border)',
            borderRadius: 'var(--radius-lg)',
            textAlign: 'center',
            gap: '1rem',
          }}>
            <div style={{
              padding: '0.75rem',
              backgroundColor: 'rgba(239, 68, 68, 0.08)',
              color: 'var(--danger)',
              borderRadius: 'var(--radius-full)',
            }}>
              <AlertTriangle size={30} />
            </div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              {t('shomaj.loadError')}
            </h3>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', maxWidth: '20rem' }}>
              {t('shomaj.loadErrorText')}
            </p>
            <button
              onClick={() => refetch()}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: 'var(--primary)',
                color: '#ffffff',
                border: 'none',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.85rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {t('common.retry')}
            </button>
          </div>
        )}

        {/* Feed Posts */}
        {!isLoading && !isError && data && (
          <>
            {data.items.length === 0 ? (
              // Empty State
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '4rem 2rem',
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--surface-border)',
                borderRadius: 'var(--radius-lg)',
                textAlign: 'center',
                gap: '1rem',
              }}>
                <div style={{
                  padding: '1rem',
                  backgroundColor: 'var(--primary-light)',
                  color: 'var(--primary)',
                  borderRadius: 'var(--radius-full)',
                }}>
                  <MessageSquare size={34} />
                </div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  {t('shomaj.emptyTitle')}
                </h3>
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)', maxWidth: '24rem' }}>
                  {t('shomaj.emptyText')}
                </p>
                <button
                  onClick={() => setIsCreateOpen(true)}
                  style={{
                    padding: '0.5rem 1.25rem',
                    backgroundColor: 'var(--primary)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    marginTop: '0.5rem',
                  }}
                >
                  {t('shomaj.firstPost')}
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {data.items.map((post) => (
                  <PostCard
                    key={post.id}
                    id={post.id}
                    author={post.author}
                    timestamp={post.created_at}
                    content={post.content}
                    mediaUrl={post.media_url}
                    category={post.category}
                    likeCount={post.like_count}
                    commentCount={post.comment_count}
                    isLikedByMe={post.is_liked_by_me}
                    isModeratorOrOwner={isStaff || post.author.id === currentUserId}
                    currentUserId={currentUserId}
                    onLikeToggle={handleLikeToggle}
                    onCommentClick={(postId) => setActiveCommentPostId(postId)}
                    onReport={(postId) => setActiveReportPostId(postId)}
                    onDelete={handleDelete}
                  />
                ))}

                {/* Pagination Controls */}
                {data.pages > 1 && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: '1rem',
                    padding: '0.5rem 0',
                  }}>
                    <button
                      disabled={page === 1}
                      onClick={() => setPage(page - 1)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        padding: '0.375rem 0.75rem',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--surface-border)',
                        backgroundColor: 'var(--surface)',
                        color: page === 1 ? 'var(--text-tertiary)' : 'var(--text-secondary)',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        cursor: page === 1 ? 'default' : 'pointer',
                      }}
                    >
                      <ChevronLeft size={16} /> Prev
                    </button>
                    <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      Page {page} of {data.pages}
                    </span>
                    <button
                      disabled={page === data.pages}
                      onClick={() => setPage(page + 1)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        padding: '0.375rem 0.75rem',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--surface-border)',
                        backgroundColor: 'var(--surface)',
                        color: page === data.pages ? 'var(--text-tertiary)' : 'var(--text-secondary)',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        cursor: page === data.pages ? 'default' : 'pointer',
                      }}
                    >
                      Next <ChevronRight size={16} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}

      </div>

      {/* Comments Drawer */}
      <Drawer
        isOpen={!!activeCommentPostId}
        onClose={() => {
          setActiveCommentPostId(null);
          setNewCommentContent('');
          setReplyingToCommentId(null);
        }}
        title="Discussion Comments"
        width="450px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', height: '100%' }}>
          {/* Create Comment Form */}
          <form onSubmit={handleCommentSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {replyingToCommentId && (
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                fontSize: '0.75rem', 
                backgroundColor: 'var(--primary-light)', 
                padding: '0.25rem 0.5rem', 
                borderRadius: 'var(--radius-sm)' 
              }}>
                <span style={{ color: 'var(--primary)', fontWeight: 600 }}>Replying to nested comment thread</span>
                <button 
                  type="button" 
                  onClick={() => setReplyingToCommentId(null)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                >
                  <X size={12} />
                </button>
              </div>
            )}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <textarea
                value={newCommentContent}
                onChange={(e) => setNewCommentContent(e.target.value)}
                placeholder="Write a comment... Use @phone to mention someone (e.g. @0101581195268)"
                style={{
                  flex: 1,
                  padding: '0.5rem',
                  border: '1px solid var(--surface-border)',
                  borderRadius: 'var(--radius-md)',
                  resize: 'vertical',
                  fontSize: '0.875rem',
                  minHeight: '2.5rem',
                  outline: 'none',
                  backgroundColor: 'var(--surface)',
                  color: 'var(--text-primary)'
                }}
                maxLength={1000}
              />
              <button
                type="submit"
                disabled={!newCommentContent.trim() || createCommentMutation.isPending}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: 'var(--primary)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  alignSelf: 'flex-end'
                }}
              >
                Send
              </button>
            </div>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>
              💡 Mentions Tip: Type @ followed by an 11-digit mobile number to notify a fellow citizen (e.g. @01712345678).
            </span>
          </form>

          {/* Comments List */}
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem', paddingBottom: '2rem' }}>
            {isCommentsLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
                <Loader2 className="animate-spin" size={24} />
              </div>
            ) : comments.length === 0 ? (
              <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                No comments yet. Be the first to start the conversation!
              </p>
            ) : (
              comments.map((comment) => renderComment(comment))
            )}
          </div>
        </div>
      </Drawer>

      {/* Report Post Modal */}
      <Modal
        isOpen={!!activeReportPostId}
        onClose={() => {
          setActiveReportPostId(null);
          setReportReason('Spam');
          setReportDetails('');
          setReportError('');
          setReportSuccess(false);
        }}
        title="Report Discussion Post"
      >
        {reportSuccess ? (
          <div style={{ textAlign: 'center', padding: '1rem' }}>
            <p style={{ color: 'var(--success)', fontWeight: 700 }}>Thank you!</p>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>The community post has been flagged for moderation review.</p>
          </div>
        ) : (
          <form onSubmit={handleReportSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Reason for report</label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                style={{
                  padding: '0.5rem',
                  border: '1px solid var(--surface-border)',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--surface)',
                  color: 'var(--text-primary)',
                  fontSize: '0.875rem'
                }}
              >
                <option value="Spam">Spam / Advertising</option>
                <option value="Harassment">Harassment or Abuse</option>
                <option value="Inappropriate">Inappropriate content</option>
                <option value="Misinformation">Misinformation / Fake news</option>
                <option value="Other">Other reason</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Details (optional)</label>
              <textarea
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Please describe why this post violates community guidelines..."
                style={{
                  padding: '0.5rem',
                  border: '1px solid var(--surface-border)',
                  borderRadius: 'var(--radius-md)',
                  minHeight: '4.5rem',
                  fontSize: '0.875rem',
                  resize: 'vertical',
                  backgroundColor: 'var(--surface)',
                  color: 'var(--text-primary)'
                }}
                maxLength={500}
              />
            </div>

            {reportError && (
              <p style={{ fontSize: '0.8rem', color: 'var(--danger)', margin: 0 }}>
                ⚠️ {reportError}
              </p>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
              <button
                type="button"
                onClick={() => setActiveReportPostId(null)}
                style={{
                  padding: '0.5rem 1rem',
                  border: '1px solid var(--surface-border)',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--surface)',
                  color: 'var(--text-secondary)',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitReportMutation.isPending}
                style={{
                  padding: '0.5rem 1rem',
                  border: 'none',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--danger)',
                  color: '#ffffff',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Submit Report
              </button>
            </div>
          </form>
        )}
      </Modal>
    </PageLayout>
  );
}
