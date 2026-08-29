import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  Sun, 
  Moon, 
  LayoutDashboard, 
  FileText, 
  CreditCard, 
  ShieldAlert, 
  Settings, 
  LogOut, 
  Menu, 
  X, 
  Bell, 
  User as UserIcon, 
  ChevronDown, 
  AlertTriangle,
  Users,
  Megaphone,
  MessageSquare,
  Sprout,
  CalendarDays,
  Calendar,
  Building2,
  Phone,
  BarChart3,
  Building,
  Search as SearchIcon
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { useAuth } from '../auth/AuthContext';
import { openGlobalSearch, useLanguage } from '../common';

interface AdminLayoutProps {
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

export function AdminLayout({ children }: AdminLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  
  // Responsive sidebar toggles
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  
  // Dropdown states
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  
  const queryClient = useQueryClient();

  const { data: dbNotifications = [] } = useQuery<any[]>({
    queryKey: ['notifications'],
    queryFn: () => apiClient.get('/notifications'),
    refetchInterval: 15000,
  });

  const readAllMutation = useMutation({
    mutationFn: () => apiClient.post<{ status: string; marked_read_count: number }>('/notifications/read-all', {}),
    onSuccess: () => {
      const markCachedNotificationsAsRead = (current: any[] | undefined) =>
        (current || []).map((notification) => ({ ...notification, is_read: true }));
      queryClient.setQueryData(['notifications'], markCachedNotificationsAsRead);
      queryClient.setQueryData(['citizen-layout-notifications'], markCachedNotificationsAsRead);
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['citizen-layout-notifications'] });
    },
    onError: () => {
      alert('Unable to mark notifications as read. Please try again.');
    }
  });

  const readSingleMutation = useMutation({
    mutationFn: (id: string) => apiClient.patch(`/notifications/${id}/read`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    }
  });

  // Click outside references to close dropdowns automatically
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);

  // Dark/Light Theme State
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const savedTheme = localStorage.getItem('color-scheme');
    return savedTheme === 'dark' || savedTheme === 'light'
      ? savedTheme
      : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  });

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

  // Handle Window Resizing for Mobile Responsiveness
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (!mobile) {
        setIsMobileDrawerOpen(false);
      }
    };
    handleResize(); // run initially
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Close dropdowns on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setIsMobileDrawerOpen(false);
  }, [location.pathname]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const markAllNotificationsAsRead = () => {
    readAllMutation.mutate();
  };

  const unreadCount = dbNotifications.filter((n: any) => !n.is_read).length;

  const navItems = [
    { label: t('admin.dashboard'), path: '/admin/dashboard', icon: <LayoutDashboard size={20} /> },
    { label: t('admin.applications'), path: '/admin/applications', icon: <FileText size={20} />, permission: 'service:review' },
    { label: t('admin.payments'), path: '/admin/payments', icon: <CreditCard size={20} />, permission: 'payment:verify' },
    { label: t('admin.complaints'), path: '/admin/complaints', icon: <MessageSquare size={20} />, permission: 'complaint:classify' },
    { label: t('admin.users'), path: '/admin/users', icon: <Users size={20} />, permission: 'user:manage_staff' },
    { label: t('admin.announcements'), path: '/admin/announcements', icon: <Megaphone size={20} />, permission: 'content:manage_announcements' },
    { label: t('admin.ngos'), path: '/admin/ngos', icon: <Building2 size={20} />, permission: 'content:manage_directories' },
    { label: t('admin.emergency'), path: '/admin/emergency-contacts', icon: <Phone size={20} />, permission: 'content:manage_directories' },
    { label: t('admin.events'), path: '/admin/events', icon: <Calendar size={20} />, permission: 'content:manage_directories' },
    { label: t('admin.surveys'), path: '/admin/surveys', icon: <BarChart3 size={20} />, permission: 'content:manage_surveys' },
    { label: t('admin.projects'), path: '/admin/projects', icon: <Building size={20} />, permission: 'project:update' },
    { label: t('admin.agriculture'), path: '/admin/agriculture', icon: <Sprout size={20} />, permission: 'agri:publish_advisory' },
    { label: t('admin.appointments'), path: '/admin/appointments', icon: <CalendarDays size={20} />, permission: 'agri:manage_slots' },
    { label: t('admin.services'), path: '/admin/services', icon: <Settings size={20} />, permission: 'service:create_schema' },
    { label: t('admin.auditLogs'), path: '/admin/audits', icon: <ShieldAlert size={20} />, permission: 'audit:read_union' },
    { label: t('admin.settings'), path: '/admin/settings', icon: <Settings size={20} />, permission: 'system:view_settings' },
  ];



  // Helper checking if a menu item should display based on user roles/permissions
  const allowedNavItems = navItems.filter(item => {
    if (!item.permission) return true;
    if (!user) return false;
    // SuperAdmin bypass
    if (user.role === 'SuperAdmin') return true;
    
    // Check role permission mapping
    const permissions = {
      UnionAdmin: ['user:manage_staff', 'user:block_citizen', 'service:create_schema', 'service:review', 'service:recommend_status', 'service:approve_certificate', 'payment:verify', 'shomaj:post', 'shomaj:moderate', 'complaint:classify', 'agri:manage_slots', 'agri:publish_advisory', 'content:manage_directories', 'content:manage_announcements', 'content:manage_surveys', 'project:update', 'audit:read_union'],
      ServiceOfficer: ['service:review', 'service:recommend_status'],
      AgricultureOfficer: ['agri:manage_slots', 'agri:publish_advisory'],
      Moderator: ['shomaj:moderate', 'complaint:classify'],
      ContentManager: ['content:manage_directories', 'content:manage_announcements', 'content:manage_surveys', 'project:update']
    };
    
    const allowed = (permissions as any)[user.role] || [];
    return allowed.includes(item.permission);
  });

  // Breadcrumbs Generator
  const getBreadcrumbs = () => {
    const parts = location.pathname.split('/').filter(Boolean);
    return parts.map((part, idx) => {
      const url = part === 'admin'
        ? '/admin/dashboard'
        : `/${parts.slice(0, idx + 1).join('/')}`;
      const isLast = idx === parts.length - 1;
      const formattedLabel = part.charAt(0).toUpperCase() + part.slice(1);
      
      // Resolve readable labels
      let label = formattedLabel;
      if (part === 'admin') label = 'Parishad Portal';
      if (part === 'dashboard') label = 'Dashboard';
      if (part === 'applications') label = 'Applications';
      if (part === 'payments') label = 'Payments';
      if (part === 'audits') label = 'Audit Logs';
      if (part === 'users') label = 'User Management';
      if (part === 'settings') label = 'Settings';
      if (part === 'services') label = 'Services';
      if (part === 'builder') label = 'Service Builder';

      return { label, url, isLast };
    });
  };

  const breadcrumbs = getBreadcrumbs();

  // Sidebar Layout Content (shared between mobile drawer and desktop panel)
  const renderSidebarContent = () => (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Brand Header */}
      <div style={{
        padding: '1.25rem 1rem',
        borderBottom: '1px solid var(--surface-border)',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem'
      }}>
        <img src="/furfuri_nagar.png" alt="Furfuri Nagar Union Parishad" style={{
          width: '2.5rem',
          height: '2.5rem',
          borderRadius: 'var(--radius-md)',
          flexShrink: 0,
          objectFit: 'cover',
          boxShadow: 'var(--shadow-glow)'
        }} />
        {(isSidebarOpen || isMobile) && (
          <div style={{ overflow: 'hidden', whiteSpace: 'nowrap' }}>
            <h3 style={{ fontSize: '1.125rem', margin: 0, fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-heading)' }}>
              Furfuri Nagar
            </h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--primary)', fontWeight: 600 }}>Parishad Panel</span>
          </div>
        )}
      </div>

      {/* Navigation List */}
      <nav className="admin-sidebar-nav" style={{ padding: '1.5rem 0.75rem', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
        {allowedNavItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.875rem 1rem',
                borderRadius: 'var(--radius-md)',
                color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
                backgroundColor: isActive ? 'var(--primary-light)' : 'transparent',
                fontWeight: isActive ? 600 : 500,
                transition: 'all var(--transition-fast)',
                textDecoration: 'none',
                boxShadow: isActive ? 'var(--shadow-glow)' : 'none'
              }}
              className="sidebar-nav-link"
            >
              <span style={{ color: isActive ? 'var(--primary)' : 'var(--text-tertiary)' }}>{item.icon}</span>
              {(isSidebarOpen || isMobile) && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Sidebar Footer Controls */}
      <div className="admin-sidebar-footer" style={{
        padding: '1.25rem 0.75rem',
        borderTop: '1px solid var(--surface-border)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem'
      }}>
        <button
          onClick={toggleTheme}
          className="btn btn-ghost"
          style={{
            justifyContent: (isSidebarOpen || isMobile) ? 'flex-start' : 'center',
            width: '100%',
            gap: '0.75rem',
            padding: '0.875rem 1rem',
            borderRadius: 'var(--radius-md)',
            color: 'var(--text-secondary)'
          }}
        >
          {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          {(isSidebarOpen || isMobile) && <span>Theme Mode</span>}
        </button>

        <button
          onClick={() => {
            logout();
            navigate('/');
          }}
          className="btn btn-ghost"
          style={{
            justifyContent: (isSidebarOpen || isMobile) ? 'flex-start' : 'center',
            width: '100%',
            gap: '0.75rem',
            padding: '0.875rem 1rem',
            borderRadius: 'var(--radius-md)',
            color: 'var(--danger)'
          }}
        >
          <LogOut size={20} />
          {(isSidebarOpen || isMobile) && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="admin-app-shell" style={{ minHeight: '100vh', display: 'flex', backgroundColor: 'var(--background)' }}>
      {/* 1. Desktop Sticky Sidebar */}
      {!isMobile && (
        <aside className="admin-sidebar" style={{
          width: isSidebarOpen ? '260px' : '80px',
          backgroundColor: 'var(--surface)',
          borderRight: '1px solid var(--surface-border)',
          transition: 'width var(--transition-normal)',
          position: 'sticky',
          top: 0,
          height: '100vh',
          zIndex: 40,
          flexShrink: 0,
          overflow: 'hidden'
        }}>
          {renderSidebarContent()}
        </aside>
      )}

      {/* 2. Mobile Nav Backdrop Overlay & Slide-over Drawer */}
      {isMobile && isMobileDrawerOpen && (
        <>
          {/* Dark overlay backdrop */}
          <div 
            onClick={() => setIsMobileDrawerOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(15, 23, 42, 0.4)',
              backdropFilter: 'blur(4px)',
              zIndex: 998,
              transition: 'opacity 0.25s ease'
            }}
          />
          {/* Absolute Drawer Panel */}
          <aside className="admin-sidebar admin-sidebar-mobile" style={{
            position: 'fixed',
            left: 0,
            top: 0,
            bottom: 0,
            width: 'min(88vw, 320px)',
            backgroundColor: 'var(--surface)',
            boxShadow: 'var(--shadow-lg)',
            zIndex: 999,
            overflow: 'hidden',
            animation: 'slideIn 0.25s cubic-bezier(0.4, 0, 0.2, 1) forwards'
          }}>
            {/* Close Button in Mobile Drawer Header */}
            <div style={{ position: 'absolute', top: '1.25rem', right: '1rem', zIndex: 10 }}>
              <button 
                onClick={() => setIsMobileDrawerOpen(false)} 
                className="btn btn-ghost" 
                style={{ padding: '0.375rem', minWidth: 'auto' }}
              >
                <X size={20} />
              </button>
            </div>
            {renderSidebarContent()}
          </aside>
          <style>{`
            @keyframes slideIn {
              from { transform: translateX(-100%); }
              to { transform: translateX(0); }
            }
          `}</style>
        </>
      )}

      {/* 3. Main Frame Area */}
      <div className="admin-frame" style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        
        {/* Sticky Header */}
        <header className="glass app-header admin-topbar" style={{
          height: '64px',
          borderBottom: '1px solid var(--surface-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          zIndex: 30,
          paddingInline: '1.5rem'
        }}>
          {/* Menu Trigger Control */}
          <button
            onClick={() => isMobile ? setIsMobileDrawerOpen(true) : setIsSidebarOpen(!isSidebarOpen)}
            className="btn btn-ghost"
            style={{ padding: '0.5rem', minWidth: 'auto', color: 'var(--text-secondary)' }}
            aria-label="Toggle Navigation Sidebar"
          >
            <Menu size={22} />
          </button>
          
          {/* Actions: Notifications & User Profile Menus */}
          <div className="admin-header-actions" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>

            <button
              type="button"
              className="btn btn-ghost language-switcher"
              onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}
              aria-label={t('nav.language')}
              title={t('nav.language')}
            >
              {language === 'en' ? 'বাংলা' : 'EN'}
            </button>

            {/* Global Search Trigger */}
            <button
              onClick={openGlobalSearch}
              className="btn btn-ghost"
              style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.4rem 0.75rem', minWidth: 'auto',
                color: 'var(--text-secondary)',
                border: '1px solid var(--surface-border)',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.8rem',
              }}
              aria-label="Open global search (Ctrl+K)"
              title="Search (Ctrl+K)"
            >
              <SearchIcon size={15} />
              <span style={{ display: 'none' }}>Search…</span>
              <kbd style={{ fontSize: '0.65rem', padding: '0.1rem 0.3rem', background: 'var(--background)', border: '1px solid var(--surface-border)', borderRadius: '4px', lineHeight: 1.4 }}>⌘K</kbd>
            </button>
            
            {/* Notifications Trigger */}
            <div ref={notificationsRef} style={{ position: 'relative' }}>
              <button
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className="btn btn-ghost"
                style={{ padding: '0.5rem', minWidth: 'auto', color: 'var(--text-secondary)', position: 'relative' }}
                aria-label="View notifications list"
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

              {/* Notifications Dropdown Card */}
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
                  animation: 'dropdownFade 0.15s ease'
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

            {/* Profile Dropdown Menu */}
            <div ref={userMenuRef} style={{ position: 'relative' }}>
              <button
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '0.25rem',
                  borderRadius: 'var(--radius-md)',
                  transition: 'background-color 0.2s',
                  outline: 'none'
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--primary-light)'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                aria-label="View user profile menu"
              >
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--primary-light)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.875rem'
                }}>
                  {user?.profile?.full_name_en?.charAt(0) || 'U'}
                </div>
                {!isMobile && (
                  <>
                    <div style={{ textAlign: 'left', lineHeight: 1.2 }}>
                      <p style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                        {user?.profile?.full_name_en || 'Staff'}
                      </p>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', margin: 0 }}>
                        {user?.role}
                      </span>
                    </div>
                    <ChevronDown size={14} style={{ color: 'var(--text-secondary)' }} />
                  </>
                )}
              </button>

              {/* Profile Dropdown Menu Overlay Card */}
              {isUserMenuOpen && (
                <div className="profile-popover" style={{
                  position: 'absolute',
                  right: 0,
                  top: '100%',
                  marginTop: '0.5rem',
                  width: '240px',
                  backgroundColor: 'var(--surface)',
                  border: '1px solid var(--surface-border)',
                  borderRadius: 'var(--radius-lg)',
                  boxShadow: 'var(--shadow-lg)',
                  overflow: 'hidden',
                  zIndex: 50,
                  animation: 'dropdownFade 0.15s ease'
                }}>
                  {/* Dropdown Header Info */}
                  <div style={{ padding: '1rem', borderBottom: '1px solid var(--surface-border)', backgroundColor: 'var(--background)' }}>
                    <p style={{ margin: '0 0 0.125rem', fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {user?.profile?.full_name_en || 'Union staff'}
                    </p>
                    <p style={{ margin: '0 0 0.25rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      {user?.phone}
                    </p>
                    <span className="badge badge-success" style={{ fontSize: '0.6875rem', padding: '0.125rem 0.5rem' }}>
                      {user?.role}
                    </span>
                  </div>

                  {/* Dropdown links */}
                  <div style={{ padding: '0.5rem 0', display: 'flex', flexDirection: 'column' }}>
                    <Link
                      to="/admin/profile"
                      style={{
                        padding: '0.625rem 1rem',
                        fontSize: '0.875rem',
                        color: 'var(--text-secondary)',
                        textDecoration: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = 'var(--primary-light)';
                        e.currentTarget.style.color = 'var(--primary)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'transparent';
                        e.currentTarget.style.color = 'var(--text-secondary)';
                      }}
                    >
                      <UserIcon size={16} />
                      My Profile
                    </Link>
                    <Link
                      to="/my-portal"
                      style={{
                        padding: '0.625rem 1rem',
                        fontSize: '0.875rem',
                        color: 'var(--text-secondary)',
                        textDecoration: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = 'var(--primary-light)';
                        e.currentTarget.style.color = 'var(--primary)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'transparent';
                        e.currentTarget.style.color = 'var(--text-secondary)';
                      }}
                    >
                      <UserIcon size={16} />
                      Citizen Frontpage
                    </Link>
                    <Link
                      to="/admin/settings"
                      style={{
                        padding: '0.625rem 1rem',
                        fontSize: '0.875rem',
                        color: 'var(--text-secondary)',
                        textDecoration: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = 'var(--primary-light)';
                        e.currentTarget.style.color = 'var(--primary)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'transparent';
                        e.currentTarget.style.color = 'var(--text-secondary)';
                      }}
                    >
                      <Settings size={16} />
                      Settings Configuration
                    </Link>
                    
                    <div style={{ borderTop: '1px solid var(--surface-border)', margin: '0.5rem 0' }} />
                    
                    <button
                      onClick={() => {
                        logout();
                        navigate('/');
                      }}
                      style={{
                        padding: '0.625rem 1rem',
                        fontSize: '0.875rem',
                        color: 'var(--danger)',
                        border: 'none',
                        background: 'none',
                        cursor: 'pointer',
                        textAlign: 'left',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        width: '100%',
                        fontWeight: 600
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--danger-light)'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <LogOut size={16} />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </header>

        {/* Dynamic Breadcrumbs Area */}
        <div style={{
          padding: '0.875rem 1.5rem',
          backgroundColor: 'var(--surface)',
          borderBottom: '1px solid var(--surface-border)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          fontSize: '0.8125rem'
        }}>
          <span style={{ color: 'var(--text-tertiary)', fontWeight: 500 }}>Location:</span>
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={crumb.url}>
              {idx > 0 && <span style={{ color: 'var(--text-tertiary)', marginInline: '0.25rem' }}>/</span>}
              {crumb.isLast ? (
                <span style={{ color: 'var(--primary)', fontWeight: 600 }}>{crumb.label}</span>
              ) : (
                <Link to={crumb.url} style={{ color: 'var(--text-secondary)', textDecoration: 'none', transition: 'color 0.2s' }}
                  onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary)'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-secondary)'}
                >
                  {crumb.label}
                </Link>
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Scrollable Panel Area */}
        <main className="admin-main" style={{ flex: 1, padding: '2rem 1.5rem', overflowY: 'auto' }}>
          {children}
        </main>
      </div>

      <style>{`
        @keyframes dropdownFade {
          from { opacity: 0; transform: translateY(-8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .sidebar-nav-link:hover {
          background-color: var(--primary-light) !important;
          color: var(--primary) !important;
        }
        .sidebar-nav-link:hover span {
          color: var(--primary) !important;
        }
      `}</style>
    </div>
  );
}
