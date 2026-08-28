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
  ShieldAlert 
} from 'lucide-react';
import { apiClient } from './api/client';
import { AuthProvider, useAuth } from './components/auth/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { WeatherCard } from './components/shared';
import { Login } from './components/auth/Login';
import { Register } from './components/auth/Register';
import { 
  StatCard, 
  DataTable, 
  Search, 
  Filters, 
  Pagination, 
  Drawer, 
  StatusBadge, 
  ConfirmationDialog,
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
  ProjectManagement
} from './components/admin';
import { ShomajFeed } from './components/shomaj';
import { ServicesDirectory, MyApplications, VerifyCertificate, CitizenAnnouncements, CitizenPortal } from './components/services';
import { GlobalSearch } from './components/common';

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
            <Route path="/about" element={<CitizenLayout><PlaceholderPage title="About PolliBondhu" /></CitizenLayout>} />

            {/* Auth Portals */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Admin routes wrapped in AdminLayout and ProtectedRoute guards */}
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
                  <AdminLayout><PlaceholderPage title="Security Audit Logs" isAdmin /></AdminLayout>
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
  const { data: weather, isLoading: weatherLoading } = useQuery({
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

interface ApplicationActivity {
  id: string;
  citizenName: string;
  serviceName: string;
  submissionDate: string;
  status: string;
  statusType: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
}

const mockActivities: ApplicationActivity[] = [
  { id: 'APP-1024', citizenName: 'Rahim Uddin', serviceName: 'Birth Registration Certificate', submissionDate: '2026-08-26', status: 'Pending Review', statusType: 'warning' },
  { id: 'APP-1023', citizenName: 'Kalam Ahmed', serviceName: 'Trade License Renewal', submissionDate: '2026-08-25', status: 'Approved', statusType: 'success' },
  { id: 'APP-1022', citizenName: 'Jahanara Begum', serviceName: 'Citizenship Certificate', submissionDate: '2026-08-25', status: 'In Process', statusType: 'info' },
  { id: 'APP-1021', citizenName: 'Karim Ullah', serviceName: 'Land Use Clearance Certificate', submissionDate: '2026-08-24', status: 'Rejected', statusType: 'danger' },
];

function AdminDashboard() {
  const [searchVal, setSearchVal] = useState('');
  const [filterVal, setFilterVal] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedActivity, setSelectedActivity] = useState<ApplicationActivity | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  // Filter activities based on search & drop downs
  const filteredActivities = mockActivities.filter((act) => {
    const matchesSearch =
      act.citizenName.toLowerCase().includes(searchVal.toLowerCase()) ||
      act.id.toLowerCase().includes(searchVal.toLowerCase()) ||
      act.serviceName.toLowerCase().includes(searchVal.toLowerCase());

    const matchesStatus =
      filterVal === 'all' ||
      (filterVal === 'pending' && act.statusType === 'warning') ||
      (filterVal === 'approved' && act.statusType === 'success') ||
      (filterVal === 'rejected' && act.statusType === 'danger');

    return matchesSearch && matchesStatus;
  });

  const columns = [
    { header: 'ID', accessor: 'id' as const },
    { header: 'Citizen Name', accessor: 'citizenName' as const },
    { header: 'Service Requested', accessor: 'serviceName' as const },
    { header: 'Submission Date', accessor: 'submissionDate' as const },
    {
      header: 'Status',
      accessor: (row: ApplicationActivity) => (
        <StatusBadge status={row.status} type={row.statusType} />
      ),
    },
  ];

  return (
    <PageLayout title="Parishad Management Overview">
      {/* Metric Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
        <StatCard title="Total Applications" value="1,248" change="+14.2%" changeType="positive" icon={<FileText size={20} />} />
        <StatCard title="Pending Payments" value="24" change="-8.1%" changeType="negative" icon={<CreditCard size={20} />} />
        <StatCard title="Active Complaints" value="12" change="No change" changeType="neutral" icon={<ShieldAlert size={20} />} />
        <StatCard title="Registered Citizens" value="8,940" change="+4.6%" changeType="positive" icon={<Users size={20} />} />
      </div>

      {/* Interactive Table Shell */}
      <div className="card" style={{ padding: '1.75rem', border: '1px solid var(--surface-border)', backgroundColor: 'var(--surface)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 0.25rem', fontFamily: 'var(--font-heading)' }}>
              Recent Applications Log
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: 0 }}>
              Live audit stream of service submissions and verification requests.
            </p>
          </div>
          
          {/* Search and Filters */}
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <Search value={searchVal} onChange={setSearchVal} placeholder="Search log..." />
            <Filters
              value={filterVal}
              onChange={setFilterVal}
              options={[
                { label: 'All Statuses', value: 'all' },
                { label: 'Pending Only', value: 'pending' },
                { label: 'Approved Only', value: 'approved' },
                { label: 'Rejected Only', value: 'rejected' },
              ]}
            />
          </div>
        </div>

        {/* Data Table */}
        <DataTable
          columns={columns}
          data={filteredActivities}
          onRowClick={(row) => setSelectedActivity(row)}
          emptyMessage="No applications match the search/filter criteria."
        />

        {/* Pagination */}
        <Pagination
          currentPage={currentPage}
          totalPages={1}
          onPageChange={setCurrentPage}
          totalItems={filteredActivities.length}
          itemsPerPage={10}
        />
      </div>

      {/* Slide-over Drawer for Application Details */}
      <Drawer
        isOpen={!!selectedActivity}
        onClose={() => setSelectedActivity(null)}
        title="Application Details"
        width="440px"
      >
        {selectedActivity && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Header Status Badge */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Reference: {selectedActivity.id}
              </span>
              <StatusBadge status={selectedActivity.status} type={selectedActivity.statusType} />
            </div>

            {/* Details Fields */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>
                  Citizen Applicant
                </label>
                <p style={{ margin: '0.125rem 0 0', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {selectedActivity.citizenName}
                </p>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>
                  Service Module
                </label>
                <p style={{ margin: '0.125rem 0 0', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  {selectedActivity.serviceName}
                </p>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>
                  Submission Timeline
                </label>
                <p style={{ margin: '0.125rem 0 0', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  {selectedActivity.submissionDate} (Online Submission)
                </p>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--surface-border)', paddingTop: '1.5rem', marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {selectedActivity.statusType === 'warning' && (
                <button
                  onClick={() => setIsConfirmOpen(true)}
                  className="btn btn-primary"
                  style={{ width: '100%', paddingBlock: '0.75rem' }}
                >
                  Quick Approve Application
                </button>
              )}
              <button
                onClick={() => setSelectedActivity(null)}
                className="btn btn-secondary"
                style={{ width: '100%', paddingBlock: '0.75rem' }}
              >
                Close Panel
              </button>
            </div>
          </div>
        )}
      </Drawer>

      {/* Confirmation Dialog Demo */}
      <ConfirmationDialog
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={() => {
          if (selectedActivity) {
            selectedActivity.status = 'Approved';
            selectedActivity.statusType = 'success';
          }
          setSelectedActivity(null);
        }}
        title="Approve Application?"
        message="Are you sure you want to instantly approve this service application? The system will digitally sign the generated certificate."
        confirmLabel="Approve Certificate"
      />
    </PageLayout>
  );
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
