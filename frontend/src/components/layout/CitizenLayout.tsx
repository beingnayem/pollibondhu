import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Sun, 
  Moon, 
  Bell, 
  CreditCard, 
  AlertTriangle, 
  Megaphone, 
  MessageSquare, 
  FileText, 
  Search,
  Menu,
  X,
  UserRound,
  ChevronDown,
  Languages
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { useAuth } from '../auth/AuthContext';
import { openGlobalSearch, useLanguage } from '../common';

interface CitizenLayoutProps {
  children: React.ReactNode;
}

const getNotificationIcon = (msgEn: string) => {
  const m = msgEn.toLowerCase();
  if (m.includes('payment') || m.includes('fee')) return <CreditCard size={16} style={{ color: 'var(--warning)' }} />;
  if (m.includes('complaint') || m.includes('nuisance') || m.includes('grievance') || m.includes('officer has been assigned')) return <AlertTriangle size={16} style={{ color: 'var(--danger)' }} />;
  if (m.includes('announcement') || m.includes('announcing')) return <Megaphone size={16} style={{ color: 'var(--info)' }} />;
  if (m.includes('mention') || m.includes('discussed')) return <MessageSquare size={16} style={{ color: 'var(--primary)' }} />;
  if (m.includes('appointment') || m.includes('slot') || m.includes('schedule')) return <Megaphone size={16} style={{ color: '#3b82f6' }} />;
  return <FileText size={16} style={{ color: 'var(--primary)' }} />;
};

export function CitizenLayout({ children }: CitizenLayoutProps) {
  const { isAuthenticated, user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const savedTheme = localStorage.getItem('color-scheme');
    return savedTheme === 'dark' || savedTheme === 'light'
      ? savedTheme
      : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  });

  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  // Close notifications dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setIsAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const { data: dbNotifications = [] } = useQuery<any[]>({
    queryKey: ['citizen-layout-notifications'],
    queryFn: () => apiClient.get('/notifications'),
    refetchInterval: 15000,
    enabled: isAuthenticated,
  });

  const readAllMutation = useMutation({
    mutationFn: () => apiClient.post<{ status: string; marked_read_count: number }>('/notifications/read-all', {}),
    onSuccess: () => {
      const markCachedNotificationsAsRead = (current: any[] | undefined) =>
        (current || []).map((notification) => ({ ...notification, is_read: true }));
      queryClient.setQueryData(['citizen-layout-notifications'], markCachedNotificationsAsRead);
      queryClient.setQueryData(['notifications'], markCachedNotificationsAsRead);
      queryClient.invalidateQueries({ queryKey: ['citizen-layout-notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: () => {
      alert('Unable to mark notifications as read. Please try again.');
    }
  });

  const readSingleMutation = useMutation({
    mutationFn: (id: string) => apiClient.patch(`/notifications/${id}/read`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['citizen-layout-notifications'] });
    }
  });

  const markAllNotificationsAsRead = () => {
    readAllMutation.mutate();
  };

  const unreadCount = dbNotifications.filter((n: any) => !n.is_read).length;

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      document.documentElement.style.colorScheme = 'dark';
      localStorage.setItem('color-scheme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
      document.documentElement.style.colorScheme = 'light';
      localStorage.setItem('color-scheme', 'light');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--background)' }}>
      {/* Header */}
      <header className="glass app-header" style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        borderBottom: '1px solid var(--surface-border)',
        padding: '1rem 0'
      }}>
        <div className="container citizen-header-inner" style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <img src="/furfuri_nagar.png" alt="Furfuri Nagar Union Parishad" style={{
              width: '2.5rem',
              height: '2.5rem',
              borderRadius: 'var(--radius-md)',
              objectFit: 'cover'
            }} />
            <div>
              <h1 style={{ fontSize: '1.25rem', margin: 0, letterSpacing: 'normal' }}>Furfuri Nagar</h1>
              <p style={{ fontSize: '0.75rem', margin: 0, opacity: 0.8 }}>{t('common.logoSubtitle')}</p>
            </div>
          </Link>

          <nav
            id="citizen-navigation"
            className={`citizen-nav${isMobileNavOpen ? ' is-open' : ''}`}
            onClick={(event) => {
              if ((event.target as HTMLElement).closest('a')) setIsMobileNavOpen(false);
            }}
            style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}
          >
            <Link to="/services" style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>{t('nav.services')}</Link>
            {isAuthenticated && (
              <Link to="/my-portal" className="citizen-nav-link" style={{ fontWeight: 600, color: 'var(--primary)' }}>{t('nav.myPortal')}</Link>
            )}
            <Link to="/shomaj" className="citizen-nav-link" style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>{t('nav.shomaj')}</Link>
            <Link to="/about" style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>{t('nav.about')}</Link>

            {isAuthenticated ? (
              <>
                {user && user.role !== 'Citizen' && (
                  <Link to="/admin/dashboard" className="citizen-nav-link" style={{ fontWeight: 600, color: 'var(--primary)', textDecoration: 'none' }}>{t('nav.adminPanel')}</Link>
                )}
                <div ref={accountMenuRef} className="citizen-account-menu">
                  <button
                    type="button"
                    className="btn btn-ghost citizen-account-trigger"
                    onClick={() => setIsAccountMenuOpen((open) => !open)}
                    aria-expanded={isAccountMenuOpen}
                    aria-haspopup="menu"
                    aria-label="Open account menu"
                  >
                    <span className="citizen-account-avatar" aria-hidden="true">
                      {user?.profile?.full_name_en?.charAt(0) || <UserRound size={17} />}
                    </span>
                    <span className="citizen-account-trigger-label">Account</span>
                    <ChevronDown size={15} aria-hidden="true" />
                  </button>
                  {isAccountMenuOpen && (
                    <div className="citizen-account-panel" role="menu">
                      <div className="citizen-account-summary">
                        <strong>{t('common.welcome', { name: user?.profile?.full_name_en || user?.phone || '' })}</strong>
                        <span>{user?.phone}</span>
                      </div>
                      <Link to="/profile" role="menuitem" className="citizen-account-item" onClick={() => setIsAccountMenuOpen(false)}>
                        <UserRound size={16} /> My Profile
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        className="citizen-account-item"
                        onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}
                      >
                        <Languages size={16} /> {language === 'en' ? 'বাংলা' : 'English'}
                      </button>
                      <button type="button" role="menuitem" className="citizen-account-item citizen-account-signout" onClick={logout}>
                        {t('common.signOut')}
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <Link to="/login" className="btn btn-primary" style={{ padding: '0.375rem 0.75rem', fontSize: '0.875rem', textDecoration: 'none' }}>
                {t('nav.signIn')}
              </Link>
            )}

            {/* Global Search Trigger */}
            <button
              onClick={openGlobalSearch}
              className="btn btn-ghost"
              style={{
                display: 'flex', alignItems: 'center', gap: '0.4rem',
                padding: '0.4rem 0.65rem', minWidth: 'auto',
                color: 'var(--text-secondary)',
                border: '1px solid var(--surface-border)',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.78rem',
              }}
              aria-label={`${t('common.search')} (Ctrl+K)`}
              title={`${t('common.search')} (Ctrl+K)`}
            >
              <Search size={15} />
              <kbd style={{ fontSize: '0.65rem', padding: '0.1rem 0.3rem', background: 'var(--background)', border: '1px solid var(--surface-border)', borderRadius: '4px', lineHeight: 1.4 }}>⌘K</kbd>
            </button>

            {isAuthenticated && (
              <div ref={notificationsRef} style={{ position: 'relative' }}>
                <button
                  onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                  className="btn btn-ghost"
                  style={{ padding: '0.5rem', minWidth: 'auto', color: 'var(--text-secondary)', position: 'relative' }}
                  aria-label={t('nav.notifications')}
                >
                  <Bell size={20} />
                  {unreadCount > 0 && (
                    <span style={{
                      position: 'absolute',
                      top: '2px',
                      right: '2px',
                      backgroundColor: 'var(--danger)',
                      color: '#fff',
                      borderRadius: '50%',
                      width: '16px',
                      height: '16px',
                      fontSize: '0.625rem',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 0 0 2px var(--surface)'
                    }}>
                      {unreadCount}
                    </span>
                  )}
                </button>

                {isNotificationsOpen && (
                  <div className="notification-popover" style={{
                    position: 'absolute',
                    right: 0,
                    top: '100%',
                    marginTop: '0.5rem',
                    width: '320px',
                    backgroundColor: 'var(--surface)',
                    border: '1px solid var(--surface-border)',
                    borderRadius: 'var(--radius-lg)',
                    boxShadow: 'var(--shadow-lg)',
                    overflow: 'hidden',
                    zIndex: 50,
                    textAlign: 'left'
                  }}>
                    <div style={{ padding: '1rem', borderBottom: '1px solid var(--surface-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h4 style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 700 }}>Notifications</h4>
                      {unreadCount > 0 && (
                        <button 
                          onClick={markAllNotificationsAsRead}
                          disabled={readAllMutation.isPending}
                          style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                        >
                          {readAllMutation.isPending ? 'Marking…' : 'Mark all read'}
                        </button>
                      )}
                    </div>
                    <div className="notification-list" style={{ maxHeight: '280px', overflowY: 'auto' }}>
                      {dbNotifications.length === 0 ? (
                        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '0.875rem' }}>
                          No new alerts.
                        </div>
                      ) : (
                        dbNotifications.map((item: any) => (
                          <div 
                            key={item.id}
                            onClick={() => {
                              if (!item.is_read) {
                                readSingleMutation.mutate(item.id);
                              }
                              setIsNotificationsOpen(false);
                              if (item.redirect_url) {
                                navigate(item.redirect_url);
                              }
                            }}
                            style={{
                              padding: '0.875rem 1rem',
                              borderBottom: '1px solid var(--surface-border)',
                              backgroundColor: item.is_read ? 'transparent' : 'var(--primary-light)',
                              display: 'flex',
                              gap: '0.75rem',
                              fontSize: '0.8125rem',
                              cursor: 'pointer'
                            }}
                          >
                            <span style={{ marginTop: '0.125rem', display: 'flex' }}>
                              {getNotificationIcon(item.message_en)}
                            </span>
                            <div>
                              <p style={{ margin: '0 0 0.25rem', color: 'var(--text-primary)', lineHeight: 1.35 }}>
                                {item.message_en}
                              </p>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                                {new Date(item.created_at).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {!isAuthenticated && (
              <button
                type="button"
                className="btn btn-ghost language-switcher"
                onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}
                aria-label={t('nav.language')}
                title={t('nav.language')}
              >
                {language === 'en' ? 'বাংলা' : 'EN'}
              </button>
            )}
            
            <button 
              onClick={toggleTheme} 
              className="btn btn-ghost" 
              aria-label="Toggle Theme"
              style={{ padding: '0.5rem', minWidth: 'auto' }}
            >
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </nav>
          <button
            type="button"
            className="btn btn-ghost citizen-menu-toggle"
            onClick={() => setIsMobileNavOpen((open) => !open)}
            aria-expanded={isMobileNavOpen}
            aria-controls="citizen-navigation"
            aria-label={isMobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {isMobileNavOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="app-main" style={{ flex: 1 }}>{children}</main>

      {/* Footer */}
      <footer style={{
        borderTop: '1px solid var(--surface-border)',
        padding: '2rem 0',
        backgroundColor: 'var(--surface)',
        marginTop: 'auto'
      }}>
        <div className="container" style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1rem',
          textAlign: 'center'
        }}>
          <p style={{ margin: 0 }}>&copy; {new Date().getFullYear()} Furfuri Nagar Union Parishad. All rights reserved.</p>
          <p style={{ fontSize: '0.875rem', margin: 0, color: 'var(--text-tertiary)' }}>
            Empowering rural communities through smart governance.
          </p>
        </div>
      </footer>
    </div>
  );
}
