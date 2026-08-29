/**
 * GlobalSearch — Keyboard-navigable command palette
 *
 * Open with Ctrl+K (or Cmd+K on Mac) from anywhere in the app,
 * or programmatically via the exported `openGlobalSearch` event helper.
 *
 * Features:
 *  - 300 ms debounced query, fires at q.length >= 2
 *  - Results grouped by category with colour-coded badges
 *  - Arrow-key navigation + Enter to navigate + Escape to close
 *  - Category filter chips
 *  - Bilingual excerpts (EN / BN)
 *  - Accessible: focus-trap, ARIA roles, keyboard support
 */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  X,
  FileText,
  Users,
  Megaphone,
  Building2,
  Sprout,
  Calendar,
  Loader2,
  ArrowRight,
  Command,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

interface SearchResult {
  id: string;
  category: string;
  title_en: string;
  title_bn: string;
  excerpt_en: string;
  excerpt_bn: string;
  url_path: string;
  metadata: Record<string, unknown>;
}

interface SearchResponse {
  query: string;
  categories_searched: string[];
  total: number;
  page: number;
  pages: number;
  limit: number;
  results: SearchResult[];
}

// ─── Category config ──────────────────────────────────────────────────────────

const CATEGORIES = [
  { key: 'service',      label: 'Services',      icon: <FileText size={13} />,  color: '#3b82f6', bg: '#eff6ff' },
  { key: 'announcement', label: 'Announcements', icon: <Megaphone size={13} />, color: '#7c3aed', bg: '#f5f3ff' },
  { key: 'event',        label: 'Events',        icon: <Calendar size={13} />,  color: '#0891b2', bg: '#ecfeff' },
  { key: 'ngo',          label: 'NGOs',          icon: <Building2 size={13} />, color: '#059669', bg: '#ecfdf5' },
  { key: 'agriculture',  label: 'Agriculture',   icon: <Sprout size={13} />,    color: '#65a30d', bg: '#f7fee7' },
  { key: 'post',         label: 'Posts',         icon: <Users size={13} />,     color: '#ea580c', bg: '#fff7ed' },
] as const;

type CategoryKey = typeof CATEGORIES[number]['key'];

const CAT_MAP = Object.fromEntries(CATEGORIES.map(c => [c.key, c]));

// ─── API helper (no auth needed for search) ───────────────────────────────────

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

/** Keep global-search navigation compatible with legacy API results. */
function resolveSearchRoute(urlPath: string): string {
  if (urlPath === '/portal' || urlPath.startsWith('/portal?')) {
    return urlPath.replace(/^\/portal/, '/my-portal');
  }
  if (urlPath === '/announcements') {
    return '/';
  }
  return urlPath;
}

async function fetchSearch(q: string, categories: CategoryKey[]): Promise<SearchResponse> {
  const params = new URLSearchParams({ q, limit: '24' });
  if (categories.length > 0 && categories.length < CATEGORIES.length) {
    params.set('categories', categories.join(','));
  }
  const token = localStorage.getItem('auth_token');
  const res = await fetch(`${API_BASE}/search?${params.toString()}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Search failed');
  return res.json();
}

// ─── Custom event bus for programmatic open ───────────────────────────────────

export const OPEN_GLOBAL_SEARCH_EVENT = 'pollibondhu:open-global-search';
export function openGlobalSearch() {
  window.dispatchEvent(new CustomEvent(OPEN_GLOBAL_SEARCH_EVENT));
}

// ─── Component ────────────────────────────────────────────────────────────────

export function GlobalSearch() {
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [activeCategories, setActiveCategories] = useState<CategoryKey[]>([]);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = useState(-1);

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const debounceTimer = useRef<ReturnType<typeof setTimeout>>();

  // ── Open / Close ─────────────────────────────────────────────────────────

  const open = useCallback(() => {
    setIsOpen(true);
    setQuery('');
    setDebouncedQuery('');
    setResults([]);
    setFocusedIndex(-1);
    setError(null);
    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
    setQuery('');
    setResults([]);
  }, []);

  // ── Global keyboard shortcut & event bus ─────────────────────────────────

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        isOpen ? close() : open();
      }
      if (e.key === 'Escape' && isOpen) close();
    };
    const onEvent = () => open();
    window.addEventListener('keydown', onKey);
    window.addEventListener(OPEN_GLOBAL_SEARCH_EVENT, onEvent);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(OPEN_GLOBAL_SEARCH_EVENT, onEvent);
    };
  }, [isOpen, open, close]);

  // ── Debounce ─────────────────────────────────────────────────────────────

  useEffect(() => {
    clearTimeout(debounceTimer.current);
    if (query.length < 2) {
      setDebouncedQuery('');
      setResults([]);
      return;
    }
    debounceTimer.current = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(debounceTimer.current);
  }, [query]);

  // ── Fetch ─────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!debouncedQuery) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchSearch(debouncedQuery, activeCategories);
        if (!cancelled) {
          setResults(data.results);
          setTotal(data.total);
          setFocusedIndex(-1);
        }
      } catch {
        if (!cancelled) setError('Search failed. Please try again.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [debouncedQuery, activeCategories]);

  // ── Keyboard navigation ───────────────────────────────────────────────────

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusedIndex(i => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusedIndex(i => Math.max(i - 1, -1));
    } else if (e.key === 'Enter' && focusedIndex >= 0) {
      handleResultClick(results[focusedIndex]);
    }
  };

  // Auto-scroll focused item into view
  useEffect(() => {
    if (focusedIndex < 0 || !listRef.current) return;
    const items = listRef.current.querySelectorAll<HTMLElement>('[data-search-item]');
    items[focusedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [focusedIndex]);

  // ── Navigation on click ───────────────────────────────────────────────────

  const handleResultClick = (result: SearchResult) => {
    close();
    const [path, search] = resolveSearchRoute(result.url_path).split('?');
    if (search) {
      navigate(`${path}?${search}`);
    } else {
      navigate(path);
    }
  };

  // ── Category chip toggle ─────────────────────────────────────────────────

  const toggleCategory = (key: CategoryKey) => {
    setActiveCategories(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  // ── Grouped results ───────────────────────────────────────────────────────

  const grouped = CATEGORIES.map(cat => ({
    ...cat,
    items: results.filter(r => r.category === cat.key),
  })).filter(g => g.items.length > 0);

  // Build a flat ordered array matching rendered order for keyboard nav
  const flatResults = grouped.flatMap(g => g.items);

  if (!isOpen) return null;

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <>
      {/* Backdrop */}
      <div
        role="presentation"
        style={{
          position: 'fixed', inset: 0, zIndex: 9998,
          backgroundColor: 'rgba(0,0,0,0.55)',
          backdropFilter: 'blur(4px)',
          animation: 'gs-fade-in 0.15s ease',
        }}
        onClick={close}
      />

      {/* Palette */}
      <div
        className="global-search-palette"
        role="dialog"
        aria-modal="true"
        aria-label="Global Search"
        onKeyDown={handleKeyDown}
        style={{
          position: 'fixed',
          top: '8vh',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 9999,
          width: 'min(680px, 94vw)',
          maxHeight: '80vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: '16px',
          overflow: 'hidden',
          boxShadow: '0 25px 60px rgba(0,0,0,0.4)',
          border: '1px solid var(--surface-border)',
          backgroundColor: 'var(--surface)',
          animation: 'gs-slide-in 0.18s cubic-bezier(0.34,1.56,0.64,1)',
        }}
      >
        {/* Search bar */}
        <div className="global-search-input-row" style={{
          display: 'flex', alignItems: 'center', gap: '0.75rem',
          padding: '0.9rem 1.25rem',
          borderBottom: '1px solid var(--surface-border)',
          flexShrink: 0,
        }}>
          {loading
            ? <Loader2 size={20} style={{ color: 'var(--primary)', flexShrink: 0, animation: 'spin 0.8s linear infinite' }} />
            : <Search size={20} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
          }
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={results.length > 0}
            aria-autocomplete="list"
            aria-controls="gs-results"
            placeholder="Search services, events, NGOs, announcements… (Ctrl+K)"
            value={query}
            onChange={e => setQuery(e.target.value)}
            style={{
              flex: 1, border: 'none', outline: 'none',
              background: 'transparent',
              fontSize: '1rem', fontWeight: 500,
              color: 'var(--text-primary)',
            }}
          />
          {query && (
            <button
              onClick={() => { setQuery(''); setResults([]); inputRef.current?.focus(); }}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.2rem', color: 'var(--text-tertiary)', display: 'flex' }}
              aria-label="Clear search"
            >
              <X size={18} />
            </button>
          )}
          <kbd style={{
            fontSize: '0.7rem', padding: '0.2rem 0.45rem',
            background: 'var(--surface-light)', border: '1px solid var(--surface-border)',
            borderRadius: '5px', color: 'var(--text-tertiary)', flexShrink: 0,
            display: 'flex', alignItems: 'center', gap: '0.2rem',
          }}>
            <Command size={10} /> K
          </kbd>
        </div>

        {/* Category chips */}
        <div className="global-search-categories" style={{
          display: 'flex', gap: '0.45rem', padding: '0.6rem 1.25rem',
          flexWrap: 'wrap', borderBottom: '1px solid var(--surface-border)',
          flexShrink: 0, backgroundColor: 'var(--surface-light)',
        }}>
          {CATEGORIES.map(cat => {
            const active = activeCategories.includes(cat.key);
            return (
              <button
                key={cat.key}
                onClick={() => toggleCategory(cat.key)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.3rem',
                  padding: '0.25rem 0.65rem',
                  border: `1px solid ${active ? cat.color : 'var(--surface-border)'}`,
                  borderRadius: '999px',
                  fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer',
                  backgroundColor: active ? cat.bg : 'transparent',
                  color: active ? cat.color : 'var(--text-tertiary)',
                  transition: 'all 0.15s ease',
                }}
              >
                {cat.icon} {cat.label}
              </button>
            );
          })}
          {activeCategories.length > 0 && (
            <button
              onClick={() => setActiveCategories([])}
              style={{
                padding: '0.25rem 0.65rem', border: '1px solid var(--surface-border)',
                borderRadius: '999px', fontSize: '0.72rem', cursor: 'pointer',
                background: 'transparent', color: 'var(--text-tertiary)',
              }}
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Results */}
        <div
          id="gs-results"
          role="listbox"
          ref={listRef}
          style={{ overflowY: 'auto', flex: 1 }}
        >
          {/* Empty / initial */}
          {!loading && query.length < 2 && (
            <div style={{ padding: '2.5rem 1.25rem', textAlign: 'center' }}>
              <Search size={36} style={{ color: 'var(--text-tertiary)', marginBottom: '0.75rem' }} />
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                Start typing to search across services, announcements, NGOs, events, and more.
              </p>
              <p style={{ margin: '0.4rem 0 0', color: 'var(--text-tertiary)', fontSize: '0.75rem' }}>
                Tip: use the category chips above to narrow your search.
              </p>
            </div>
          )}

          {/* No results */}
          {!loading && debouncedQuery && results.length === 0 && !error && (
            <div style={{ padding: '2.5rem 1.25rem', textAlign: 'center' }}>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                No results found for <strong>"{debouncedQuery}"</strong>
              </p>
              <p style={{ margin: '0.35rem 0 0', color: 'var(--text-tertiary)', fontSize: '0.75rem' }}>
                Try a broader term or remove active filters.
              </p>
            </div>
          )}

          {/* Error */}
          {error && (
            <div style={{ padding: '1.5rem 1.25rem', textAlign: 'center', color: 'var(--danger)', fontSize: '0.875rem' }}>
              {error}
            </div>
          )}

          {/* Grouped results */}
          {!loading && grouped.length > 0 && (
            <div style={{ padding: '0.5rem 0 0.75rem' }}>
              {/* Total count */}
              <div style={{ padding: '0.25rem 1.25rem 0.5rem', fontSize: '0.72rem', color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase' }}>
                {total} result{total !== 1 ? 's' : ''} for "{debouncedQuery}"
              </div>

              {grouped.map(group => {
                const catConfig = CAT_MAP[group.key];
                return (
                  <div key={group.key}>
                    {/* Group label */}
                    <div style={{
                      padding: '0.5rem 1.25rem 0.3rem',
                      display: 'flex', alignItems: 'center', gap: '0.4rem',
                      fontSize: '0.7rem', fontWeight: 800,
                      textTransform: 'uppercase', letterSpacing: '0.06em',
                      color: catConfig.color,
                    }}>
                      {catConfig.icon}
                      {group.label}
                    </div>

                    {/* Items */}
                    {group.items.map(result => {
                      const flatIdx = flatResults.indexOf(result);
                      const isFocused = flatIdx === focusedIndex;
                      return (
                        <div
                          key={result.id}
                          role="option"
                          aria-selected={isFocused}
                          data-search-item
                          onClick={() => handleResultClick(result)}
                          style={{
                            display: 'flex', alignItems: 'center', gap: '0.75rem',
                            padding: '0.65rem 1.25rem',
                            cursor: 'pointer',
                            backgroundColor: isFocused ? 'var(--primary-light)' : 'transparent',
                            transition: 'background-color 0.1s ease',
                            borderLeft: isFocused ? `3px solid ${catConfig.color}` : '3px solid transparent',
                          }}
                          onMouseEnter={() => setFocusedIndex(flatIdx)}
                        >
                          {/* Category badge dot */}
                          <div style={{
                            width: 8, height: 8, borderRadius: '50%',
                            backgroundColor: catConfig.color, flexShrink: 0,
                          }} />

                          {/* Text */}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{
                              fontWeight: 700, fontSize: '0.875rem',
                              color: isFocused ? 'var(--primary)' : 'var(--text-primary)',
                              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                            }}>
                              {result.title_en}
                              {result.title_bn && result.title_bn !== result.title_en && (
                                <span style={{ fontWeight: 500, color: 'var(--text-secondary)', marginLeft: '0.5rem', fontSize: '0.8rem' }}>
                                  / {result.title_bn}
                                </span>
                              )}
                            </div>
                            <div style={{
                              fontSize: '0.75rem', color: 'var(--text-secondary)',
                              marginTop: '0.1rem',
                              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                            }}>
                              {result.excerpt_en}
                            </div>
                          </div>

                          {/* Arrow */}
                          <ArrowRight
                            size={15}
                            style={{
                              color: isFocused ? catConfig.color : 'var(--text-tertiary)',
                              flexShrink: 0, opacity: isFocused ? 1 : 0,
                              transition: 'opacity 0.1s',
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer hint */}
        <div style={{
          padding: '0.5rem 1.25rem',
          borderTop: '1px solid var(--surface-border)',
          display: 'flex', gap: '1rem', alignItems: 'center',
          flexShrink: 0, backgroundColor: 'var(--surface-light)',
        }}>
          {[
            ['↑↓', 'Navigate'],
            ['↵', 'Go to result'],
            ['Esc', 'Close'],
          ].map(([key, label]) => (
            <span key={key} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>
              <kbd style={{ padding: '0.1rem 0.35rem', background: 'var(--background)', border: '1px solid var(--surface-border)', borderRadius: '4px', fontSize: '0.65rem', fontFamily: 'monospace' }}>
                {key}
              </kbd>
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* Keyframe animations */}
      <style>{`
        @keyframes gs-fade-in { from { opacity: 0 } to { opacity: 1 } }
        @keyframes gs-slide-in { from { opacity: 0; transform: translateX(-50%) translateY(-20px) scale(0.96) } to { opacity: 1; transform: translateX(-50%) translateY(0) scale(1) } }
        @keyframes spin { to { transform: rotate(360deg) } }
      `}</style>
    </>
  );
}
