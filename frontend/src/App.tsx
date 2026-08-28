import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { CitizenLayout } from './components/layout/CitizenLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { PageLayout } from './components/layout/PageLayout';
import { useState } from 'react';
import { 
  Shield, 
  Users, 
  FileText, 
  QrCode, 
  CheckCircle, 
  CloudSun, 
  HelpCircle, 
  Activity, 
  CreditCard, 
  ShieldAlert,
  BarChart3,
  CalendarDays,
  Megaphone,
  HeartHandshake,
  Landmark,
  ArrowRight
} from 'lucide-react';
import { apiClient } from './api/client';
import { AuthProvider, useAuth } from './components/auth/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { WeatherCard } from './components/shared';
import { Login } from './components/auth/Login';
import { Register } from './components/auth/Register';
import { 
  StatCard, 
  Search, 
  StatusBadge, 
  UserManagement,
  ServiceBuilder,
  ServiceManagement,
  ApplicationManagement,
  PaymentSettings,
  PaymentVerification,
  AnnouncementManagement,
  ComplaintManagement,
  AgricultureManagement,
  AppointmentManagement,
  NgoManagement,
  EmergencyContactManagement,
  EventManagement,
  SurveyManagement,
  ProjectManagement,
  AuditLogManagement
} from './components/admin';
import { ShomajFeed } from './components/shomaj';
import { ServicesDirectory, VerifyCertificate, CitizenAnnouncements, CitizenPortal } from './components/services';
import { GlobalSearch, LanguageProvider } from './components/common';

interface LandingWeather {
  temp_c: number;
  condition_en: string;
  condition_bn: string;
  humidity: number;
  wind_kph: number;
  rain_probability: number;
  is_suitable_for_harvesting: boolean;
  updated_at: string;
  is_fallback?: boolean;
}

// Create a central QueryClient
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <LanguageProvider>
          <Router>
            <GlobalSearch />
            <Routes>
            {/* Public / Citizen Routes */}
            <Route path="/" element={<CitizenLayout><LandingPage /></CitizenLayout>} />
            <Route path="/services" element={<CitizenLayout><ServicesDirectory /></CitizenLayout>} />
            <Route
              path="/my-applications"
              element={<Navigate to="/my-portal" replace />}
            />
            <Route
              path="/my-portal"
              element={
                <ProtectedRoute>
                  <CitizenLayout><CitizenPortal /></CitizenLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/shomaj"
              element={
                <ProtectedRoute>
                  <CitizenLayout><ShomajFeed /></CitizenLayout>
                </ProtectedRoute>
              }
            />
            <Route path="/verify-certificate" element={<CitizenLayout><VerifyCertificate /></CitizenLayout>} />
            <Route path="/about" element={<CitizenLayout><AboutPage /></CitizenLayout>} />

            {/* Auth Portals */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Admin routes wrapped in AdminLayout and ProtectedRoute guards */}
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['SuperAdmin', 'UnionAdmin', 'ServiceOfficer', 'AgricultureOfficer', 'Moderator', 'ContentManager']}>
                  <AdminLayout><AdminDashboard /></AdminLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/applications"
              element={
                <ProtectedRoute requiredPermission="service:review">
                  <AdminLayout><ApplicationManagement /></AdminLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/payments"
              element={
                <ProtectedRoute requiredPermission="payment:verify">
                  <AdminLayout><PaymentVerification /></AdminLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/complaints"
              element={
                <ProtectedRoute requiredPermission="complaint:classify">
                  <AdminLayout><ComplaintManagement /></AdminLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/agriculture"
              element={
                <ProtectedRoute requiredPermission="agri:publish_advisory">
                  <AdminLayout><AgricultureManagement /></AdminLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/appointments"
              element={
                <ProtectedRoute requiredPermission="agri:manage_slots">
                  <AdminLayout><AppointmentManagement /></AdminLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/ngos"
              element={
                <ProtectedRoute requiredPermission="content:manage_directories">
                  <AdminLayout><NgoManagement /></AdminLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/emergency-contacts"
              element={
                <ProtectedRoute requiredPermission="content:manage_directories">
                  <AdminLayout><EmergencyContactManagement /></AdminLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/events"
              element={
                <ProtectedRoute requiredPermission="content:manage_directories">
                  <AdminLayout><EventManagement /></AdminLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/surveys"
              element={
                <ProtectedRoute requiredPermission="content:manage_surveys">
                  <AdminLayout><SurveyManagement /></AdminLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/projects"
              element={
                <ProtectedRoute requiredPermission="project:update">
                  <AdminLayout><ProjectManagement /></AdminLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/audits"
              element={
                <ProtectedRoute requiredPermission="audit:read_union">
                  <AdminLayout><AuditLogManagement /></AdminLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute requiredPermission="user:manage_staff">
                  <AdminLayout><UserManagement /></AdminLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/services"
              element={
                <ProtectedRoute requiredPermission="service:create_schema">
                  <AdminLayout><ServiceManagement /></AdminLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/services/builder"
              element={
                <ProtectedRoute requiredPermission="service:create_schema">
                  <AdminLayout><ServiceBuilder /></AdminLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/announcements"
              element={
                <ProtectedRoute requiredPermission="content:manage_announcements">
                  <AdminLayout><AnnouncementManagement /></AdminLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <ProtectedRoute allowedRoles={['SuperAdmin', 'UnionAdmin']}>
                  <AdminLayout><PaymentSettings /></AdminLayout>
                </ProtectedRoute>
              }
            />
            </Routes>
          </Router>
        </LanguageProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

// Landing Dashboard Page
function LandingPage() {
  const { isAuthenticated } = useAuth();

  // Query backend health using our new API Client
  const { data, isLoading, error } = useQuery({
    queryKey: ['health'],
    queryFn: () => apiClient.get<{ status: string; services?: Record<string, string> }>('/health'),
    refetchInterval: 15000
  });

  // Query weather if authenticated
  const { data: weather = null, isLoading: weatherLoading } = useQuery<LandingWeather | null>({
    queryKey: ['landing-weather'],
    queryFn: () => apiClient.get('/weather'),
    enabled: isAuthenticated
  });

  return (
    <div className="container" style={{ paddingBlock: '3rem' }}>
      {/* Hero Welcome */}
      <section style={{ textAlign: 'center', marginBottom: '4rem' }}>
        <h2 style={{ fontSize: '3rem', fontWeight: 800, marginBottom: '1rem', letterSpacing: '-0.03em' }}>
          আপনার ইউনিয়নের ডিজিটাল সেবা
        </h2>
        <p style={{ fontSize: '1.25rem', maxWidth: '700px', margin: '0 auto 2rem', color: 'var(--text-secondary)' }}>
          Access citizen services, verified certificates, agricultural assistance, community shomaj networks, and payment verifications easily in English & Bangla.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
          <button className="btn btn-primary">Get Started</button>
          <Link to="/admin/dashboard" className="btn btn-secondary">Enter Admin Portal</Link>
        </div>
      </section>

      {/* Announcements Board */}
      <CitizenAnnouncements />

      {/* Weather & Health widgets grid */}
      <section style={{ 
        display: 'grid', 
        gridTemplateColumns: isAuthenticated ? 'repeat(auto-fit, minmax(300px, 1fr))' : '1fr', 
        gap: '1.5rem', 
        maxWidth: '900px', 
        marginInline: 'auto', 
        marginBottom: '4rem',
        alignItems: 'stretch'
      }}>
        {isAuthenticated && (
          <WeatherCard weather={weather} isLoading={weatherLoading} />
        )}
        
        <div className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', border: '1px solid var(--surface-border)', backgroundColor: 'var(--surface)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Activity size={24} style={{ color: 'var(--primary)' }} />
              <div>
                <h3 style={{ fontSize: '1.125rem', margin: 0 }}>System Health Status</h3>
                <p style={{ fontSize: '0.875rem', margin: 0, color: 'var(--text-tertiary)' }}>Live connection to FastAPI backend</p>
              </div>
            </div>
            <div>
              {isLoading && <span className="badge badge-info">Checking...</span>}
              {error && <span className="badge badge-danger">Offline</span>}
              {data && data.status === 'healthy' && <span className="badge badge-success">Online</span>}
              {data && data.status !== 'healthy' && <span className="badge badge-warning">Degraded</span>}
            </div>
          </div>
          
          {data && (
            <div style={{ marginTop: '1rem', borderTop: '1px solid var(--surface-border)', paddingTop: '1rem', fontSize: '0.875rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div><strong>Backend API:</strong> {data.services?.backend || 'offline'}</div>
                <div><strong>Database:</strong> {data.services?.database || 'offline'}</div>
                <div><strong>Cache (Redis):</strong> {data.services?.redis || 'offline'}</div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Core Feature Matrix */}
      <section style={{ marginBottom: '4rem' }}>
        <h3 style={{ textAlign: 'center', fontSize: '1.75rem', marginBottom: '2.5rem' }}>Core Modules</h3>
        
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '2rem'
        }}>
          <FeatureCard 
            icon={<Shield size={24} />} 
            title="Citizen Portal" 
            desc="Register and apply securely for certificates, permits, and union benefits with dual-language support." 
          />
          <FeatureCard 
            icon={<Users size={24} />} 
            title="Shomaj Community" 
            desc="Connect with local neighbors, track local community developments, events, and report public complaints." 
          />
          <FeatureCard 
            icon={<FileText size={24} />} 
            title="Dynamic Service Forms" 
            desc="Interactive, step-by-step applications customized dynamically by Parishad administrators." 
          />
          <FeatureCard 
            icon={<QrCode size={24} />} 
            title="QR Verification" 
            desc="Instantly verify the authenticity of official Parishad-signed digital certificates using QR scanning." 
          />
          <FeatureCard 
            icon={<CheckCircle size={24} />} 
            title="Manual Payment Review" 
            desc="Secure processing for manual bKash/Nagad transactions checked by administrative officers." 
          />
          <FeatureCard 
            icon={<CloudSun size={24} />} 
            title="Agri & Weather Help" 
            desc="Get daily localized crop advices, weather reports, and book appointments with field officers." 
          />
        </div>
      </section>
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'flex-start' }}>
      <div style={{
        padding: '0.75rem',
        backgroundColor: 'var(--primary-light)',
        color: 'var(--primary)',
        borderRadius: 'var(--radius-md)'
      }}>
        {icon}
      </div>
      <h4 style={{ fontSize: '1.25rem', margin: 0 }}>{title}</h4>
      <p style={{ margin: 0, fontSize: '0.9375rem' }}>{desc}</p>
    </div>
  );
}

function AboutPage() {
  const principles = [
    { icon: <Landmark size={20} />, title: 'Local-first governance', text: 'A clear digital front door for Union Parishad services, information, and accountability.' },
    { icon: <HeartHandshake size={20} />, title: 'Made for every citizen', text: 'Bilingual content and straightforward workflows keep essential services approachable.' },
    { icon: <Shield size={20} />, title: 'Trust by design', text: 'Verified certificates, transparent application tracking, and role-based administration.' }
  ];

  return (
    <div className="container about-page page-shell">
      <section className="about-hero">
        <div className="about-hero-copy">
          <span className="about-eyebrow">ABOUT POLLIBONDHU</span>
          <h2>Digital services with a local heartbeat.</h2>
          <p>PolliBondhu brings everyday Union Parishad services into one dependable, bilingual place for citizens, officers, and the communities they serve.</p>
          <Link to="/services" className="btn btn-primary">Explore services <ArrowRight size={16} /></Link>
        </div>
        <div className="about-hero-mark" aria-hidden="true"><Landmark size={64} /></div>
      </section>

      <section className="about-principles" aria-label="PolliBondhu principles">
        {principles.map((principle) => (
          <article className="about-principle card" key={principle.title}>
            <div className="about-principle-icon">{principle.icon}</div>
            <h3>{principle.title}</h3>
            <p>{principle.text}</p>
          </article>
        ))}
      </section>

      <section className="about-story">
        <div>
          <span className="about-eyebrow">ONE CONNECTED PLATFORM</span>
          <h3>From application to outcome, without the runaround.</h3>
        </div>
        <div className="about-story-copy">
          <p>Citizens can discover services, submit forms, follow progress, make manual MFS payments, and verify certificates. Parishad teams get focused tools to review applications, publish updates, manage community programs, and keep records moving.</p>
          <p className="about-bangla">পল্লীবন্ধু নাগরিক ও পরিষদের মধ্যে সহজ, স্বচ্ছ এবং নির্ভরযোগ্য ডিজিটাল যোগাযোগ তৈরি করে।</p>
        </div>
      </section>
    </div>
  );
}

interface AnalyticsOverview {
  total_citizens: number;
  applications: number;
  pending_applications: number;
  payments: number;
  complaints: number;
  announcements: number;
  appointments: number;
  recent_applications: Array<{
    id: string;
    tracking_id: string | null;
    citizen_name: string;
    service_name: string;
    status: string;
    created_at: string;
  }>;
}

interface ServiceAnalyticsItem { service_id: string; title_en: string; title_bn: string; applications: number; pending_applications: number; issued_applications: number; revenue: number; is_active: boolean; }
interface GroupedAnalytics { key: string; count: number; }
interface ComplaintAnalytics { total: number; by_status: GroupedAnalytics[]; by_category: GroupedAnalytics[]; by_priority: GroupedAnalytics[]; }
interface WardAnalyticsItem { ward_number: number; citizens: number; applications: number; complaints: number; appointments: number; posts: number; }
interface EngagementAnalytics { posts: number; likes: number; comments: number; bookmarks: number; active_citizens: number; participation_rate: number; }

function AdminDashboard() {
  const [searchVal, setSearchVal] = useState('');
  const overviewQuery = useQuery<AnalyticsOverview>({ queryKey: ['admin-analytics-overview'], queryFn: () => apiClient.get('/analytics/overview'), refetchInterval: 30000 });
  const servicesQuery = useQuery<ServiceAnalyticsItem[]>({ queryKey: ['admin-analytics-services'], queryFn: () => apiClient.get('/analytics/services'), refetchInterval: 30000 });
  const complaintsQuery = useQuery<ComplaintAnalytics>({ queryKey: ['admin-analytics-complaints'], queryFn: () => apiClient.get('/analytics/complaints'), refetchInterval: 30000 });
  const wardsQuery = useQuery<WardAnalyticsItem[]>({ queryKey: ['admin-analytics-wards'], queryFn: () => apiClient.get('/analytics/wards'), refetchInterval: 30000 });
  const engagementQuery = useQuery<EngagementAnalytics>({ queryKey: ['admin-analytics-engagement'], queryFn: () => apiClient.get('/analytics/engagement'), refetchInterval: 30000 });
  const overview = overviewQuery.data;
  const filteredActivities = (overview?.recent_applications || []).filter((activity) => `${activity.tracking_id || activity.id} ${activity.citizen_name} ${activity.service_name}`.toLowerCase().includes(searchVal.toLowerCase()));
  const statusType = (status: string): 'success' | 'warning' | 'danger' | 'info' => {
    if (status === 'Approved' || status === 'Issued') return 'success';
    if (status === 'Rejected' || status === 'Payment Rejected') return 'danger';
    if (status === 'Submitted' || status.includes('Pending') || status === 'Under Review') return 'warning';
    return 'info';
  };

  return (
    <PageLayout title="Parishad Management Overview">
      {overviewQuery.isLoading ? <div className="card" style={{ textAlign: 'center' }}>Loading live analytics...</div> : overviewQuery.error ? <div className="card" style={{ color: 'var(--danger)' }}>Analytics unavailable. Refresh to try again.</div> : <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <StatCard title="Citizens" value={String(overview?.total_citizens ?? 0)} change="Live total" changeType="neutral" icon={<Users size={20} />} />
        <StatCard title="Applications" value={String(overview?.applications ?? 0)} change={`${overview?.pending_applications ?? 0} pending`} changeType="neutral" icon={<FileText size={20} />} />
        <StatCard title="Payments" value={String(overview?.payments ?? 0)} change="Live total" changeType="neutral" icon={<CreditCard size={20} />} />
        <StatCard title="Complaints" value={String(overview?.complaints ?? 0)} change="Live total" changeType="neutral" icon={<ShieldAlert size={20} />} />
        <StatCard title="Announcements" value={String(overview?.announcements ?? 0)} change="Live total" changeType="neutral" icon={<Megaphone size={20} />} />
        <StatCard title="Appointments" value={String(overview?.appointments ?? 0)} change="Live total" changeType="neutral" icon={<CalendarDays size={20} />} />
      </div>

      <div className="card dashboard-analytics-panel" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 0.25rem' }}>Recent Applications</h3>
            <p style={{ fontSize: '0.875rem', margin: 0 }}>Live records from the application register.</p>
          </div>
          <Search value={searchVal} onChange={setSearchVal} placeholder="Search recent applications..." />
        </div>
        <div style={{ overflowX: 'auto' }}><table className="data-table"><thead><tr><th>Reference</th><th>Citizen</th><th>Service</th><th>Status</th><th>Date</th></tr></thead><tbody>{filteredActivities.map((activity) => <tr key={activity.id}><td>{activity.tracking_id || activity.id.slice(0, 8)}</td><td>{activity.citizen_name}</td><td>{activity.service_name}</td><td><StatusBadge status={activity.status} type={statusType(activity.status)} /></td><td>{new Date(activity.created_at).toLocaleDateString()}</td></tr>)}</tbody></table>{filteredActivities.length === 0 && <p style={{ textAlign: 'center', padding: '1.5rem' }}>No live applications found.</p>}</div>
      </div>

      <div className="dashboard-analytics-grid">
        <AnalyticsListPanel title="Service analytics" icon={<BarChart3 size={18} />} items={servicesQuery.data?.map(service => ({ label: service.title_en, value: `${service.applications} applications`, meta: `${service.pending_applications} pending · ৳${service.revenue.toLocaleString()}` })) || []} loading={servicesQuery.isLoading} />
        <AnalyticsListPanel title="Complaint analytics" icon={<ShieldAlert size={18} />} items={complaintsQuery.data?.by_status.map(item => ({ label: item.key.replaceAll('_', ' '), value: `${item.count}`, meta: 'complaints' })) || []} loading={complaintsQuery.isLoading} />
        <AnalyticsListPanel title="Citizen engagement" icon={<Users size={18} />} items={engagementQuery.data ? [{ label: 'Active citizens', value: String(engagementQuery.data.active_citizens), meta: `${engagementQuery.data.participation_rate}% participation` }, { label: 'Community posts', value: String(engagementQuery.data.posts), meta: `${engagementQuery.data.comments} comments · ${engagementQuery.data.likes} likes` }] : []} loading={engagementQuery.isLoading} />
        <AnalyticsListPanel title="Ward activity" icon={<Landmark size={18} />} items={wardsQuery.data?.filter(ward => ward.citizens || ward.applications || ward.complaints || ward.posts).map(ward => ({ label: `Ward ${ward.ward_number}`, value: `${ward.citizens} citizens`, meta: `${ward.applications} applications · ${ward.complaints} complaints` })) || []} loading={wardsQuery.isLoading} />
      </div>
      </>}
    </PageLayout>
  );
}

function AnalyticsListPanel({ title, icon, items, loading }: { title: string; icon: React.ReactNode; items: Array<{ label: string; value: string; meta: string }>; loading: boolean }) {
  return <section className="card analytics-list-panel"><div className="section-heading"><h3>{icon} {title}</h3></div>{loading ? <p>Loading...</p> : items.length === 0 ? <p>No recorded data.</p> : items.slice(0, 6).map(item => <div className="analytics-list-row" key={`${item.label}-${item.value}`}><strong>{item.label}</strong><span>{item.value}</span><small>{item.meta}</small></div>)}</section>;
}

function PlaceholderPage({ title, isAdmin = false }: { title: string; isAdmin?: boolean }) {
  const container = (
    <div style={{ textAlign: 'center', padding: '4rem 0' }}>
      <HelpCircle size={64} style={{ color: 'var(--text-tertiary)', marginBottom: '1.5rem' }} />
      <h2>{title}</h2>
      <p style={{ maxWidth: '600px', margin: '0 auto 2rem' }}>
        This page represents a core module in PolliBondhu. The system skeleton is running, and full features will be loaded.
      </p>
      <Link to={isAdmin ? "/admin/dashboard" : "/"} className="btn btn-primary">
        Return to Dashboard
      </Link>
    </div>
  );

  if (isAdmin) {
    return <PageLayout title={title}>{container}</PageLayout>;
  }

  return <div className="container">{container}</div>;
}
