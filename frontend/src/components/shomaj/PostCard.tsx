import { useState } from 'react';
import { Heart, MessageSquare, MoreVertical, Edit3, Trash2, EyeOff, ShieldAlert } from 'lucide-react';
import { useLanguage } from '../common';

export interface PostAuthor {
  id: string;
  name: string;
  avatarUrl?: string | null;
  role?: string;
}

interface PostCardProps {
  id: string;
  author: PostAuthor;
  timestamp: string | Date;
  content: string;
  mediaUrl?: string | null;
  category: string;
  likeCount?: number;
  commentCount?: number;
  isLikedByMe?: boolean;
  isModeratorOrOwner?: boolean;
  currentUserId?: string;
  onLikeToggle?: (postId: string, liked: boolean) => void;
  onCommentClick?: (postId: string) => void;
  onEdit?: (postId: string) => void;
  onDelete?: (postId: string) => void;
  onHide?: (postId: string) => void;
  onBlockAuthor?: (authorId: string) => void;
  onReport?: (postId: string) => void;
}

export function PostCard({
  id,
  author,
  timestamp,
  content,
  mediaUrl,
  category,
  likeCount = 0,
  commentCount = 0,
  isLikedByMe = false,
  isModeratorOrOwner = false,
  currentUserId,
  onLikeToggle,
  onCommentClick,
  onEdit,
  onDelete,
  onHide,
  onBlockAuthor,
  onReport,
}: PostCardProps) {
  const { language, t } = useLanguage();
  const [liked, setLiked] = useState(isLikedByMe);
  const [currentLikes, setCurrentLikes] = useState(likeCount);
  const [menuOpen, setMenuOpen] = useState(false);

  const formattedTime = () => {
    try {
      const date = new Date(timestamp);
      return date.toLocaleDateString(language === 'bn' ? 'bn-BD' : undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return String(timestamp);
    }
  };

  const getCategoryColor = (cat: string) => {
    const check = cat.toLowerCase();
    if (check.includes('help')) return { text: '#b45309', bg: '#fef3c7' }; // Amber
    if (check.includes('alert') || check.includes('danger')) return { text: '#b91c1c', bg: '#fee2e2' }; // Red
    if (check.includes('event')) return { text: '#1d4ed8', bg: '#dbeafe' }; // Blue
    if (check.includes('announcement') || check.includes('notice')) return { text: '#6d28d9', bg: '#ede9fe' }; // Purple
    return { text: '#047857', bg: '#e6f4ea' }; // Emerald
  };

  const catColors = getCategoryColor(category);

  const handleLike = () => {
    const nextState = !liked;
    setLiked(nextState);
    setCurrentLikes((prev) => (nextState ? prev + 1 : prev - 1));
    if (onLikeToggle) {
      onLikeToggle(id, nextState);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  const getRoleBadgeColor = (role?: string) => {
    if (!role) return { text: 'var(--text-secondary)', bg: 'var(--surface-border)' };
    const check = role.toLowerCase();
    if (check.includes('admin') || check.includes('moderator')) {
      return { text: 'var(--primary)', bg: 'var(--primary-light)' };
    }
    return { text: 'var(--text-secondary)', bg: 'var(--surface-border)' };
  };

  const roleColors = getRoleBadgeColor(author.role);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        padding: '1.25rem',
        backgroundColor: 'var(--surface)',
        border: '1px solid var(--surface-border)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-sm)',
        transition: 'all var(--transition-normal)',
        position: 'relative',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = 'var(--shadow-md)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
        setMenuOpen(false);
      }}
    >
      {/* Header Area */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {/* Avatar */}
          {author.avatarUrl ? (
            <img
              src={author.avatarUrl}
              alt={author.name}
              style={{
                width: '2.5rem',
                height: '2.5rem',
                borderRadius: 'var(--radius-full)',
                objectFit: 'cover',
                border: '2px solid var(--primary-light)',
              }}
            />
          ) : (
            <div
              style={{
                width: '2.5rem',
                height: '2.5rem',
                borderRadius: 'var(--radius-full)',
                backgroundColor: 'var(--primary-light)',
                color: 'var(--primary)',
                fontWeight: 700,
                fontSize: '0.875rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                letterSpacing: '0.05em',
              }}
            >
              {getInitials(author.name)}
            </div>
          )}

          {/* Name & Timestamp */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.125rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                {author.name}
              </span>
              {author.role && (
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    padding: '0.125rem 0.375rem',
                    borderRadius: 'var(--radius-sm)',
                    color: roleColors.text,
                    backgroundColor: roleColors.bg,
                  }}
                >
                  {author.role}
                </span>
              )}
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
              {formattedTime()}
            </span>
          </div>
        </div>

        {/* Action Toggle */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            style={{
              padding: '0.375rem',
              borderRadius: 'var(--radius-full)',
              color: 'var(--text-secondary)',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--background)')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <MoreVertical size={18} />
          </button>

          {/* Dropdown Menu */}
          {menuOpen && (
            <div
              className="post-action-menu"
              style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                marginTop: '0.25rem',
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--surface-border)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-lg)',
                zIndex: 10,
                minWidth: '10.5rem',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {isModeratorOrOwner && onEdit && (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit(id);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.625rem 0.875rem',
                    fontSize: '0.85rem',
                    color: 'var(--text-secondary)',
                    background: 'none',
                    border: 'none',
                    textAlign: 'left',
                    cursor: 'pointer',
                    width: '100%',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--background)')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <Edit3 size={15} style={{ color: 'var(--text-secondary)' }} /> {t('shomaj.edit')}
                </button>
              )}
              {isModeratorOrOwner && onHide && (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onHide(id);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.625rem 0.875rem',
                    fontSize: '0.85rem',
                    color: 'var(--text-secondary)',
                    background: 'none',
                    border: 'none',
                    textAlign: 'left',
                    cursor: 'pointer',
                    width: '100%',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--background)')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <EyeOff size={15} style={{ color: 'var(--text-secondary)' }} /> {t('shomaj.hide')}
                </button>
              )}
              {isModeratorOrOwner && onDelete && (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete(id);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.625rem 0.875rem',
                    fontSize: '0.85rem',
                    color: 'var(--danger)',
                    background: 'none',
                    border: 'none',
                    textAlign: 'left',
                    cursor: 'pointer',
                    width: '100%',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--background)')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <Trash2 size={15} style={{ color: 'var(--danger)' }} /> {t('shomaj.delete')}
                </button>
              )}
              {onReport && author.id !== currentUserId && (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onReport(id);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.625rem 0.875rem',
                    fontSize: '0.85rem',
                    color: 'var(--danger)',
                    background: 'none',
                    border: 'none',
                    textAlign: 'left',
                    cursor: 'pointer',
                    width: '100%',
                    borderTop: '1px solid var(--surface-border)',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--background)')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <ShieldAlert size={15} style={{ color: 'var(--danger)' }} /> {t('shomaj.report')}
                </button>
              )}
              {onBlockAuthor && author.id !== currentUserId && (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onBlockAuthor(author.id);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.625rem 0.875rem',
                    fontSize: '0.85rem',
                    color: 'var(--danger)',
                    background: 'none',
                    border: 'none',
                    textAlign: 'left',
                    cursor: 'pointer',
                    width: '100%',
                    borderTop: '1px solid var(--surface-border)',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--background)')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <ShieldAlert size={15} style={{ color: 'var(--danger)' }} /> {t('shomaj.block')}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Category Badge */}
      <div style={{ display: 'flex' }}>
        <span
          style={{
            fontSize: '0.725rem',
            fontWeight: 700,
            padding: '0.2rem 0.5rem',
            borderRadius: 'var(--radius-sm)',
            color: catColors.text,
            backgroundColor: catColors.bg,
            textTransform: 'uppercase',
            letterSpacing: '0.03em',
          }}
        >
          {t(`shomaj.category.${category.toLowerCase()}`)}
        </span>
      </div>

      {/* Content Text */}
      <p
        style={{
          fontSize: '0.925rem',
          lineHeight: '1.5',
          color: 'var(--text-secondary)',
          margin: 0,
          whiteSpace: 'pre-line',
        }}
      >
        {content}
      </p>

      {/* Media Rendering */}
      {mediaUrl && (
        <div
          style={{
            width: '100%',
            maxHeight: '22rem',
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
            border: '1px solid var(--surface-border)',
            backgroundColor: 'var(--background)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <img
            src={mediaUrl}
            alt="Post Attachment"
            style={{
              maxWidth: '100%',
              maxHeight: '22rem',
              objectFit: 'contain',
              transition: 'transform var(--transition-normal)',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.015)')}
            onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          />
        </div>
      )}

      {/* Actions (Like/Comment buttons) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
          paddingTop: '0.75rem',
          borderTop: '1px solid var(--surface-border)',
        }}
      >
        {/* Like Button */}
        <button
          onClick={handleLike}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.375rem',
            padding: '0.4rem 0.75rem',
            borderRadius: 'var(--radius-full)',
            border: 'none',
            background: liked ? 'rgba(239, 68, 68, 0.08)' : 'none',
            color: liked ? 'var(--danger)' : 'var(--text-secondary)',
            cursor: 'pointer',
            fontSize: '0.85rem',
            fontWeight: 600,
            transition: 'all var(--transition-fast)',
          }}
          onMouseEnter={(e) => {
            if (!liked) e.currentTarget.style.backgroundColor = 'var(--background)';
          }}
          onMouseLeave={(e) => {
            if (!liked) e.currentTarget.style.backgroundColor = 'transparent';
          }}
        >
          <Heart size={16} fill={liked ? 'currentColor' : 'none'} />
          <span>{currentLikes}</span>
        </button>

        {/* Comment Button */}
        <button
          onClick={() => onCommentClick && onCommentClick(id)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.375rem',
            padding: '0.4rem 0.75rem',
            borderRadius: 'var(--radius-full)',
            border: 'none',
            background: 'none',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            fontSize: '0.85rem',
            fontWeight: 600,
            transition: 'all var(--transition-fast)',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--background)')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
        >
          <MessageSquare size={16} />
          <span>{commentCount}</span>
        </button>
      </div>
    </div>
  );
}
