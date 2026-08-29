import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { useAuth } from '../auth/AuthContext';
import { useLanguage } from '../common';
import { Drawer } from '../admin/Drawer';
import { StatusBadge } from '../admin/StatusBadge';
import { Modal } from '../admin/Modal';
import { PaymentInstructions } from './PaymentInstructions';
import { ApplicationTimeline } from '../shared/ApplicationTimeline';
import { WeatherCard } from '../shared/WeatherCard';
import { Pagination } from '../admin/Pagination';
import { 
  User, 
  FileText, 
  AlertTriangle, 
  MessageSquare, 
  PlusCircle, 
  ArrowRight, 
  Clock, 
  CheckCircle2, 
  Info,
  Calendar,
  CalendarDays,
  Eye,
  Shield,
  Tag,
  Download,
  Printer,
  Sprout,
  BookOpen,
  Search,
  Menu,
  ChevronDown,
  XCircle,
  ChevronRight,
  CloudSun,
  CloudRain,
  Building2,
  Globe,
  ExternalLink,
  Mail,
  PhoneCall,
  BarChart3,
  Building,
  DollarSign,
  MapPin,
  Phone,
  TrendingUp
} from 'lucide-react';

/* ─── Interfaces ────────────────────────────────────────────────────────── */

interface Profile {
  full_name_en: string;
  full_name_bn: string;
  nid: string | null;
  brn: string | null;
  ward_number: number;
  village: string;
  date_of_birth: string;
}

interface NGO {
  id: string;
  name_en: string;
  name_bn: string;
  category: string;
  description_en: string;
  description_bn: string;
  phone: string;
  email: string | null;
  website: string | null;
  office_address_en: string;
  office_address_bn: string;
  contact_person_en: string | null;
  contact_person_bn: string | null;
  is_active: boolean;
  created_at: string;
}

interface EmergencyContact {
  id: string;
  name_en: string;
  name_bn: string;
  phone: string;
  category: string;
  is_active: boolean;
  created_at: string;
}

interface Event {
  id: string;
  title_en: string;
  title_bn: string;
  description_en: string;
  description_bn: string;
  event_date: string;
  location_en: string;
  location_bn: string;
  max_participants: number | null;
  is_active: boolean;
  registration_count: number;
  is_registered_by_me: boolean;
}

interface SurveyOption {
  id: string;
  option_text_en: string;
  option_text_bn: string;
}

interface SurveyQuestion {
  id: string;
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
  questions: SurveyQuestion[];
  response_count: number;
  is_voted_by_me: boolean;
}

interface ProjectTimelineUpdate {
  id: string;
  update_title_en: string;
  update_title_bn: string;
  update_description_en: string;
  update_description_bn: string;
  progress: number;
  updated_at: string;
}

interface DevelopmentProject {
  id: string;
  title_en: string;
  title_bn: string;
  description_en: string;
  description_bn: string;
  budget: number;
  location_en: string;
  location_bn: string;
  start_date: string;
  end_date: string;
  status: string;
  progress: number;
  contractor_name_en: string | null;
  contractor_name_bn: string | null;
  timeline_updates: ProjectTimelineUpdate[];
}

interface Application {
  id: string;
  tracking_id: string | null;
  form_id: string;
  current_status: string;
  submitted_values: Record<string, any>;
  schema_snapshot: {
    title_en: string;
    title_bn: string;
    fee_amount: number;
    processing_time: string | null;
    fields: Array<{ name: string; label_en: string; label_bn: string }>;
  };
  created_at: string;
  updated_at: string;
  certificate?: {
    id: string;
    application_id: string;
    certificate_number: string;
    verification_token: string;
    issued_at: string;
    pdf_url: string | null;
    qr_code_url: string | null;
    is_active: boolean;
  } | null;
  history: Array<{
    id: string;
    old_status: string | null;
    new_status: string;
    comment: string | null;
    changed_by: string;
    changed_at: string;
  }>;
}

interface ComplaintTimeline {
  id: string;
  status: string;
  notes: string | null;
  created_at: string;
}

interface Complaint {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string | null;
  ward_number: number;
  priority: string;
  status: string;
  is_anonymous: boolean;
  assigned_officer?: {
    profile?: {
      full_name_en: string;
    };
  } | null;
  created_at: string;
}

interface ShomajPost {
  id: string;
  content: string;
  category: string;
  created_at: string;
  like_count: number;
  comment_count: number;
  author: {
    id: string;
    name: string;
  };
}

interface OfficerSummary {
  id: string;
  phone: string;
  full_name_en: string;
  full_name_bn: string;
  has_availability: boolean;
}

interface SlotRow {
  time_slot_start: string;
  time_slot_end: string;
  is_available: boolean;
}

interface AppointmentRecord {
  id: string;
  appointment_date: string;
  time_slot_start: string;
  time_slot_end: string;
  topic: string;
  citizen_notes: string | null;
  officer_notes: string | null;
  status: string;
  created_at: string;
  officer: { id: string; full_name_en: string; full_name_bn: string; phone: string } | null;
  citizen: { id: string; full_name_en: string; full_name_bn: string; phone: string } | null;
}

const APPT_STATUS: Record<string, { label: string; color: string; bg: string }> = {
  PENDING:   { label: 'Pending',   color: 'var(--warning)',  bg: 'var(--warning-light)' },
  CONFIRMED: { label: 'Confirmed', color: 'var(--primary)',  bg: 'var(--primary-light)' },
  CANCELLED: { label: 'Cancelled', color: 'var(--danger)',   bg: '#fee2e2' },
  COMPLETED: { label: 'Completed', color: 'var(--success)',  bg: 'var(--success-light)' },
  NO_SHOW:   { label: 'No Show',   color: '#6b7280',         bg: '#f3f4f6' },
};

function ApptStatusBadge({ status }: { status: string }) {
  const cfg = APPT_STATUS[status] ?? { label: status, color: 'var(--text-secondary)', bg: '#f3f4f6' };
  return (
    <span style={{
      fontSize: '0.75rem', fontWeight: 700, padding: '0.2rem 0.6rem',
      borderRadius: 'var(--radius-sm)', color: cfg.color, backgroundColor: cfg.bg,
    }}>
      {cfg.label}
    </span>
  );
}

const PRIORITY_COLOR_MAP: Record<string, 'info' | 'warning' | 'danger'> = {
  'Low': 'info',
  'LOW': 'info',
  'Medium': 'warning',
  'MEDIUM': 'warning',
  'High': 'danger',
  'HIGH': 'danger',
  'Critical': 'danger',
  'CRITICAL': 'danger',
};

/* ─── Component ──────────────────────────────────────────────────────────── */

export function CitizenPortal() {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  // Active view tab state
  const [activeTab, setActiveTab] = useState<'dashboard' | 'applications' | 'complaints' | 'shomaj' | 'agriculture' | 'appointments' | 'ngos' | 'emergencies' | 'events' | 'surveys' | 'projects'>('dashboard');
  const [isSectionMenuOpen, setIsSectionMenuOpen] = useState(false);
  const [isOfficerPickerOpen, setIsOfficerPickerOpen] = useState(false);
  const selectPortalSection = (tab: typeof activeTab) => {
    setActiveTab(tab);
    setIsSectionMenuOpen(false);
  };

  // Appointment booking state
  const [apptOfficerId, setApptOfficerId] = useState('');
  const [apptDate, setApptDate] = useState('');
  const [apptSlot, setApptSlot] = useState('');
  const [apptTopic, setApptTopic] = useState('');
  const [apptNotes, setApptNotes] = useState('');
  const [apptError, setApptError] = useState('');
  const [apptSuccess, setApptSuccess] = useState(false);

  // Agriculture / Crops states
  const [cropSearch, setCropSearch] = useState('');
  const [cropSeason, setCropSeason] = useState('');
  const [cropPage, setCropPage] = useState(1);
  const [selectedCrop, setSelectedCrop] = useState<any | null>(null);

  // NGO states
  const [ngoSearch, setNgoSearch] = useState('');
  const [ngoCategory, setNgoCategory] = useState('All');
  const [ngoPage, setNgoPage] = useState(1);

  // Emergency states
  const [emergencySearch, setEmergencySearch] = useState('');
  const [emergencyCategory, setEmergencyCategory] = useState('All');
  const [emergencyPage, setEmergencyPage] = useState(1);

  // Event states
  const [eventSearch, setEventSearch] = useState('');
  const [eventPage, setEventPage] = useState(1);

  // Survey states
  const [selectedVoteAnswers, setSelectedVoteAnswers] = useState<Record<string, string>>({});
  const [surveyPage, setSurveyPage] = useState(1);

  // Project states
  const [selectedPublicProjectTimeline, setSelectedPublicProjectTimeline] = useState<DevelopmentProject | null>(null);

  // Modal and drawer details state
  const [isFileComplaintOpen, setIsFileComplaintOpen] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);

  // New complaint form state
  const [complaintTitle, setComplaintTitle] = useState('');
  const [complaintDesc, setComplaintDesc] = useState('');
  const [complaintCategory, setComplaintCategory] = useState('Roads & Transport');
  const [complaintLocation, setComplaintLocation] = useState('');
  const [complaintWard, setComplaintWard] = useState(1);
  const [complaintPriority, setComplaintPriority] = useState('Medium');
  const [complaintAnonymous, setComplaintAnonymous] = useState(false);
  const [complaintError, setComplaintError] = useState('');
  const [complaintSuccess, setComplaintSuccess] = useState(false);

  // Fetch local weather
  const { data: weather = null, isLoading: weatherLoading } = useQuery<any>({
    queryKey: ['citizen-weather'],
    queryFn: () => apiClient.get('/weather'),
  });

  // Fetch applications list
  const { data: applications = [] } = useQuery<Application[]>({
    queryKey: ['citizen-applications'],
    queryFn: () => apiClient.get<Application[]>('/applications/my'),
  });

  // Fetch complaints list
  const { data: complaints = [], refetch: refetchComplaints } = useQuery<Complaint[]>({
    queryKey: ['citizen-complaints'],
    queryFn: () => apiClient.get<Complaint[]>('/complaints/my-complaints'),
  });

  useEffect(() => {
    const parameters = new URLSearchParams(location.search);
    const requestedTab = parameters.get('tab');
    const validTabs = ['dashboard', 'applications', 'complaints', 'shomaj', 'agriculture', 'appointments', 'ngos', 'emergencies', 'events', 'surveys', 'projects'];
    if (requestedTab && validTabs.includes(requestedTab)) {
      setActiveTab(requestedTab as typeof activeTab);
    }

    const complaintId = parameters.get('complaint_id');
    if (complaintId) {
      const complaint = complaints.find((item) => item.id === complaintId);
      if (complaint) {
        setActiveTab('complaints');
        setSelectedComplaint(complaint);
      }
    }
  }, [location.search, complaints]);

  // Fetch complaints timeline details
  const { data: timeline = [], isLoading: timelineLoading } = useQuery<ComplaintTimeline[]>({
    queryKey: ['complaint-timeline', selectedComplaint?.id],
    queryFn: () => apiClient.get<ComplaintTimeline[]>(`/complaints/${selectedComplaint?.id}/timeline`),
    enabled: !!selectedComplaint?.id,
  });

  // Fetch community posts list (to filter user's posts)
  const { data: shomajData } = useQuery<any>({
    queryKey: ['citizen-shomaj-posts'],
    queryFn: () => apiClient.get('/shomaj/posts?limit=100'),
  });

  const shomajPosts = (shomajData?.items ?? []).filter((p: ShomajPost) => p.author.id === user?.id);

  // Fetch crops lists
  const { data: crops = [], isLoading: cropsLoading } = useQuery<any[]>({
    queryKey: ['citizen-crops', cropSearch, cropSeason],
    queryFn: () => apiClient.get('/crops', {
      params: {
        search: cropSearch || undefined,
        season: cropSeason || undefined,
      }
    }),
    enabled: activeTab === 'agriculture',
  });
  const cropItemsPerPage = 6;
  const paginatedCrops = crops.slice((cropPage - 1) * cropItemsPerPage, cropPage * cropItemsPerPage);

  // Fetch NGOs list
  const { data: ngos = [], isLoading: ngosLoading } = useQuery<NGO[]>({
    queryKey: ['citizen-ngos', ngoSearch, ngoCategory],
    queryFn: () => apiClient.get<NGO[]>('/ngos', {
      params: {
        q: ngoSearch || undefined,
        category: ngoCategory === 'All' ? undefined : ngoCategory,
      }
    }),
    enabled: activeTab === 'ngos',
  });
  const ngoItemsPerPage = 6;
  const paginatedNgos = ngos.slice((ngoPage - 1) * ngoItemsPerPage, ngoPage * ngoItemsPerPage);

  // Fetch emergency contacts list
  const { data: emergencyContacts = [], isLoading: contactsLoading } = useQuery<EmergencyContact[]>({
    queryKey: ['citizen-emergency-contacts', emergencySearch, emergencyCategory],
    queryFn: () => apiClient.get<EmergencyContact[]>('/emergency-contacts', {
      params: {
        q: emergencySearch || undefined,
        category: emergencyCategory === 'All' ? undefined : emergencyCategory,
      }
    }),
    enabled: activeTab === 'emergencies',
  });
  const emergencyItemsPerPage = 6;
  const paginatedEmergencyContacts = emergencyContacts.slice((emergencyPage - 1) * emergencyItemsPerPage, emergencyPage * emergencyItemsPerPage);

  // Fetch Events list
  const { data: events = [], isLoading: eventsLoading, refetch: refetchEvents } = useQuery<Event[]>({
    queryKey: ['citizen-events'],
    queryFn: () => apiClient.get<Event[]>('/events'),
    enabled: activeTab === 'events',
  });
  const eventItemsPerPage = 6;
  const paginatedEvents = events.slice((eventPage - 1) * eventItemsPerPage, eventPage * eventItemsPerPage);

  // Event registration mutation
  const registerEventMutation = useMutation({
    mutationFn: (eventId: string) => apiClient.post(`/events/${eventId}/register`),
    onSuccess: () => {
      refetchEvents();
      queryClient.invalidateQueries({ queryKey: ['db-notifications'] });
    },
    onError: (err: any) => {
      alert(err.message || 'Failed to register for the event. Note capacity limits.');
    }
  });

  const cancelEventRegistrationMutation = useMutation({
    mutationFn: (eventId: string) => apiClient.delete(`/events/${eventId}/register`),
    onSuccess: () => {
      refetchEvents();
      queryClient.invalidateQueries({ queryKey: ['citizen-layout-notifications'] });
    },
    onError: (err: any) => {
      alert(err.message || 'Failed to cancel event registration.');
    }
  });

  // Fetch Surveys list
  const { data: surveys = [], isLoading: surveysLoading, refetch: refetchSurveys } = useQuery<Survey[]>({
    queryKey: ['citizen-surveys'],
    queryFn: () => apiClient.get<Survey[]>('/surveys'),
    enabled: activeTab === 'surveys',
  });
  const surveyItemsPerPage = 6;
  const paginatedSurveys = surveys.slice((surveyPage - 1) * surveyItemsPerPage, surveyPage * surveyItemsPerPage);

  // Survey voting mutation
  const voteSurveyMutation = useMutation({
    mutationFn: ({ surveyId, payload }: { surveyId: string; payload: any }) => 
      apiClient.post(`/surveys/${surveyId}/vote`, payload),
    onSuccess: () => {
      refetchSurveys();
      setSelectedVoteAnswers({});
      alert('Your vote has been recorded! Thank you for participating.');
    },
    onError: (err: any) => {
      alert(err.message || 'Failed to submit vote response.');
    }
  });

  // Fetch Development Projects list
  const { data: projects = [], isLoading: projectsLoading } = useQuery<DevelopmentProject[]>({
    queryKey: ['citizen-projects'],
    queryFn: () => apiClient.get<DevelopmentProject[]>('/projects'),
    enabled: activeTab === 'projects',
  });

  // Fetch officers list
  const { data: officers = [] } = useQuery<OfficerSummary[]>({
    queryKey: ['appointment-officers'],
    queryFn: () => apiClient.get('/appointments/officers'),
    enabled: activeTab === 'appointments',
  });

  // Fetch available slots for chosen officer + date
  const { data: slots = [], isLoading: slotsLoading } = useQuery<SlotRow[]>({
    queryKey: ['appointment-slots', apptOfficerId, apptDate],
    queryFn: () => apiClient.get(`/appointments/officers/${apptOfficerId}/slots`, { params: { date: apptDate } }),
    enabled: !!(apptOfficerId && apptDate && activeTab === 'appointments'),
  });

  // Fetch citizen's existing appointments
  const { data: myAppts = [], refetch: refetchAppts } = useQuery<AppointmentRecord[]>({
    queryKey: ['my-appointments'],
    queryFn: () => apiClient.get('/appointments/my'),
    enabled: activeTab === 'appointments',
  });

  // Create Complaint Mutation
  const createComplaintMutation = useMutation({
    mutationFn: (payload: any) => apiClient.post('/complaints', payload),
    onSuccess: () => {
      setComplaintSuccess(true);
      setComplaintError('');
      refetchComplaints();
      setTimeout(() => {
        setIsFileComplaintOpen(false);
        setComplaintTitle('');
        setComplaintDesc('');
        setComplaintCategory('Roads & Transport');
        setComplaintLocation('');
        setComplaintWard(1);
        setComplaintPriority('Medium');
        setComplaintAnonymous(false);
        setComplaintSuccess(false);
      }, 1500);
    },
    onError: (err: any) => {
      setComplaintError(err.message || 'Failed to file grievance.');
    }
  });

  // Book appointment mutation
  const bookApptMutation = useMutation({
    mutationFn: (payload: any) => apiClient.post('/appointments', payload),
    onSuccess: () => {
      setApptSuccess(true);
      setApptError('');
      refetchAppts();
      setTimeout(() => {
        setApptSuccess(false);
        setApptOfficerId('');
        setApptDate('');
        setApptSlot('');
        setApptTopic('');
        setApptNotes('');
      }, 2000);
    },
    onError: (err: any) => {
      setApptError(err.response?.data?.detail || err.message || 'Failed to book appointment.');
    },
  });

  // Cancel appointment mutation
  const cancelApptMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/appointments/${id}`),
    onSuccess: () => refetchAppts(),
    onError: (err: any) => alert(err.response?.data?.detail || err.message || 'Cannot cancel appointment.'),
  });

  const handleBookAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apptOfficerId || !apptDate || !apptSlot || !apptTopic.trim()) {
      setApptError('Please fill in all fields and select a time slot.');
      return;
    }
    setApptError('');
    bookApptMutation.mutate({
      officer_id: apptOfficerId,
      appointment_date: apptDate,
      time_slot_start: apptSlot,
      topic: apptTopic.trim(),
      citizen_notes: apptNotes.trim() || null,
    });
  };

  const handleComplaintSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintTitle.trim() || !complaintDesc.trim()) {
      setComplaintError('Title and description content cannot be empty.');
      return;
    }
    setComplaintError('');
    createComplaintMutation.mutate({
      title: complaintTitle.trim(),
      description: complaintDesc.trim(),
      category: complaintCategory,
      location: complaintLocation.trim() || null,
      ward_number: complaintWard,
      priority: complaintPriority,
      is_anonymous: complaintAnonymous,
    });
  };

  const downloadCertificate = async (applicationId: string, trackingId: string | null) => {
    try {
      // Certificate downloads are PDF bytes, not API JSON. Read the response as
      // a blob so the API client never attempts JSON parsing.
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`/api/v1/certificates/download/${applicationId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) {
        throw new Error('Failed to download certificate.');
      }
      const certificatePdf = await response.blob();
      const url = window.URL.createObjectURL(certificatePdf);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Certificate_${trackingId || applicationId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err.message || 'An error occurred while downloading the certificate.');
    }
  };

  // Status mapping colors
  const getStatusType = (status: string): any => {
    const s = status.toUpperCase();
    if (s.includes('RESOLVED') || s.includes('CLOSED') || s.includes('APPROVED') || s.includes('ISSUED')) return 'success';
    if (s.includes('PENDING') || s.includes('REVIEW') || s.includes('ASSIGNED')) return 'info';
    if (s.includes('PROGRESS')) return 'warning';
    return 'danger';
  };

  return (
    <div className="container citizen-portal" style={{ paddingBlock: '2.5rem' }}>
      <div className="citizen-portal-layout" style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: '2rem', alignItems: 'flex-start' }}>
        
        {/* Left Nav Tabs */}
        <button
          type="button"
          className="btn btn-secondary citizen-section-toggle"
          onClick={() => setIsSectionMenuOpen((open) => !open)}
          aria-expanded={isSectionMenuOpen}
          aria-controls="citizen-portal-sections"
          aria-label={t('portal.sections')}
        >
          <Menu size={21} />
          <span>{t('portal.sections')}</span>
        </button>
        {isSectionMenuOpen && <button type="button" className="citizen-section-backdrop" aria-label={t('common.close')} onClick={() => setIsSectionMenuOpen(false)} />}
        <aside id="citizen-portal-sections" className={`citizen-portal-sidebar${isSectionMenuOpen ? ' is-open' : ''}`} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <button 
            onClick={() => selectPortalSection('dashboard')}
            className="btn" 
            style={{ 
              justifyContent: 'flex-start', 
              padding: '0.75rem 1rem', 
              backgroundColor: activeTab === 'dashboard' ? 'var(--primary-light)' : 'transparent',
              color: activeTab === 'dashboard' ? 'var(--primary)' : 'var(--text-secondary)',
              border: 'none',
              fontWeight: 700
            }}
          >
            {t('portal.dashboardHub')}
          </button>
          <button 
            onClick={() => selectPortalSection('applications')}
            className="btn" 
            style={{ 
              justifyContent: 'flex-start', 
              padding: '0.75rem 1rem', 
              backgroundColor: activeTab === 'applications' ? 'var(--primary-light)' : 'transparent',
              color: activeTab === 'applications' ? 'var(--primary)' : 'var(--text-secondary)',
              border: 'none',
              fontWeight: 700
            }}
          >
            {t('portal.secApplications')} ({applications.length})
          </button>
          <button 
            onClick={() => selectPortalSection('complaints')}
            className="btn" 
            style={{ 
              justifyContent: 'flex-start', 
              padding: '0.75rem 1rem', 
              backgroundColor: activeTab === 'complaints' ? 'var(--primary-light)' : 'transparent',
              color: activeTab === 'complaints' ? 'var(--primary)' : 'var(--text-secondary)',
              border: 'none',
              fontWeight: 700
            }}
          >
            {t('portal.grievances')} ({complaints.length})
          </button>
          <button 
            onClick={() => selectPortalSection('shomaj')}
            className="btn" 
            style={{ 
              justifyContent: 'flex-start', 
              padding: '0.75rem 1rem', 
              backgroundColor: activeTab === 'shomaj' ? 'var(--primary-light)' : 'transparent',
              color: activeTab === 'shomaj' ? 'var(--primary)' : 'var(--text-secondary)',
              border: 'none',
              fontWeight: 700
            }}
          >
            {t('portal.myPosts')} ({shomajPosts.length})
          </button>
          <button 
            onClick={() => selectPortalSection('agriculture')}
            className="btn" 
            style={{ 
              justifyContent: 'flex-start', 
              padding: '0.75rem 1rem', 
              backgroundColor: activeTab === 'agriculture' ? 'var(--primary-light)' : 'transparent',
              color: activeTab === 'agriculture' ? 'var(--primary)' : 'var(--text-secondary)',
              border: 'none',
              fontWeight: 700
            }}
          >
            {t('portal.agriculture')}
          </button>
          <button 
            onClick={() => selectPortalSection('appointments')}
            className="btn" 
            style={{ 
              justifyContent: 'flex-start', 
              padding: '0.75rem 1rem', 
              backgroundColor: activeTab === 'appointments' ? 'var(--primary-light)' : 'transparent',
              color: activeTab === 'appointments' ? 'var(--primary)' : 'var(--text-secondary)',
              border: 'none',
              fontWeight: 700
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CalendarDays size={15} />
              {t('portal.appointments')} {myAppts.filter(a => ['PENDING','CONFIRMED'].includes(a.status)).length > 0 && (
                <span style={{ background: 'var(--primary)', color: '#fff', borderRadius: '999px', padding: '0.1rem 0.45rem', fontSize: '0.7rem', fontWeight: 800 }}>
                  {myAppts.filter(a => ['PENDING','CONFIRMED'].includes(a.status)).length}
                </span>
              )}
            </span>
          </button>
          <button 
            onClick={() => selectPortalSection('ngos')}
            className="btn" 
            style={{ 
              justifyContent: 'flex-start', 
              padding: '0.75rem 1rem', 
              backgroundColor: activeTab === 'ngos' ? 'var(--primary-light)' : 'transparent',
              color: activeTab === 'ngos' ? 'var(--primary)' : 'var(--text-secondary)',
              border: 'none',
              fontWeight: 700
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Building2 size={15} />
              {t('portal.ngos')}
            </span>
          </button>
          <button 
            onClick={() => selectPortalSection('emergencies')}
            className="btn" 
            style={{ 
              justifyContent: 'flex-start', 
              padding: '0.75rem 1rem', 
              backgroundColor: activeTab === 'emergencies' ? 'var(--primary-light)' : 'transparent',
              color: activeTab === 'emergencies' ? 'var(--primary)' : 'var(--text-secondary)',
              border: 'none',
              fontWeight: 700
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <PhoneCall size={15} />
              {t('portal.emergency')}
            </span>
          </button>
          <button 
            onClick={() => selectPortalSection('events')}
            className="btn" 
            style={{ 
              justifyContent: 'flex-start', 
              padding: '0.75rem 1rem', 
              backgroundColor: activeTab === 'events' ? 'var(--primary-light)' : 'transparent',
              color: activeTab === 'events' ? 'var(--primary)' : 'var(--text-secondary)',
              border: 'none',
              fontWeight: 700
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Calendar size={15} />
              {t('portal.events')}
            </span>
          </button>
          <button 
            onClick={() => selectPortalSection('surveys')}
            className="btn" 
            style={{ 
              justifyContent: 'flex-start', 
              padding: '0.75rem 1rem', 
              backgroundColor: activeTab === 'surveys' ? 'var(--primary-light)' : 'transparent',
              color: activeTab === 'surveys' ? 'var(--primary)' : 'var(--text-secondary)',
              border: 'none',
              fontWeight: 700
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BarChart3 size={15} />
              {t('portal.surveys')}
            </span>
          </button>
          <button 
            onClick={() => selectPortalSection('projects')}
            className="btn" 
            style={{ 
              justifyContent: 'flex-start', 
              padding: '0.75rem 1rem', 
              backgroundColor: activeTab === 'projects' ? 'var(--primary-light)' : 'transparent',
              color: activeTab === 'projects' ? 'var(--primary)' : 'var(--text-secondary)',
              border: 'none',
              fontWeight: 700
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Building size={15} />
              {t('portal.projects')}
            </span>
          </button>
        </aside>

        {/* Main Tab Area */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* TAB 1: DASHBOARD HUB */}
          {activeTab === 'dashboard' && (
            <>
              {/* Profile Card banner */}
              <div className="card" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap', background: 'linear-gradient(135deg, var(--primary) 0%, #1e40af 100%)', color: '#ffffff' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800 }}>{t('portal.welcomeName', { name: (language === 'bn' ? user?.profile?.full_name_bn : user?.profile?.full_name_en) || user?.phone || '' })}</h2>
                  <p style={{ margin: '0.25rem 0 0', opacity: 0.8, fontSize: '0.875rem' }}>
                    {t('portal.villageWard', { village: user?.profile?.village || t('portal.notAvailable'), ward: user?.profile?.ward_number || t('portal.notAvailable') })}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', fontSize: '0.75rem', backgroundColor: 'rgba(255,255,255,0.15)', padding: '0.5rem 1rem', borderRadius: 'var(--radius-md)' }}>
                  <span>{t('portal.nid')}: <strong>{user?.profile?.nid || t('portal.notAvailable')}</strong></span>
                </div>
              </div>

              {/* Weather advisory widget */}
              <div style={{ marginBottom: '1rem', maxWidth: '800px' }}>
                <WeatherCard weather={weather} isLoading={weatherLoading} />
              </div>

              {/* Metrics row */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
                <div className="card" style={{ padding: '1rem', display: 'flex', gap: '0.75rem', alignItems: 'center', backgroundColor: 'var(--surface)' }}>
                  <div style={{ padding: '0.5rem', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', display: 'flex' }}>
                    <FileText size={20} />
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{t('portal.appsFiled')}</span>
                    <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>{applications.length}</h4>
                  </div>
                </div>

                <div className="card" style={{ padding: '1rem', display: 'flex', gap: '0.75rem', alignItems: 'center', backgroundColor: 'var(--surface)' }}>
                  <div style={{ padding: '0.5rem', borderRadius: 'var(--radius-md)', backgroundColor: 'rgba(239,68,68,0.1)', color: 'var(--danger)', display: 'flex' }}>
                    <AlertTriangle size={20} />
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{t('portal.grievancesLogged')}</span>
                    <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>{complaints.length}</h4>
                  </div>
                </div>

                <div className="card" style={{ padding: '1rem', display: 'flex', gap: '0.75rem', alignItems: 'center', backgroundColor: 'var(--surface)' }}>
                  <div style={{ padding: '0.5rem', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--success-light)', color: 'var(--success)', display: 'flex' }}>
                    <MessageSquare size={20} />
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{t('portal.posts')}</span>
                    <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>{shomajPosts.length}</h4>
                  </div>
                </div>
              </div>

              {/* Quick Actions Panel */}
              <div className="card" style={{ padding: '1.25rem', backgroundColor: 'var(--surface)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>{t('portal.quickActions')}</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
                  <button onClick={() => navigate('/services')} className="btn btn-secondary" style={{ justifyContent: 'space-between', padding: '0.75rem' }}>
                    <span>{t('portal.applyCertificate')}</span>
                    <ArrowRight size={16} />
                  </button>
                  <button onClick={() => setIsFileComplaintOpen(true)} className="btn btn-primary" style={{ justifyContent: 'space-between', padding: '0.75rem' }}>
                    <span>{t('portal.fileComplaint')}</span>
                    <PlusCircle size={16} />
                  </button>
                  <button onClick={() => navigate('/shomaj')} className="btn btn-secondary" style={{ justifyContent: 'space-between', padding: '0.75rem' }}>
                    <span>{t('portal.browseBoard')}</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>

              {/* Recents Splits */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
                
                {/* Recent Applications (max 3) */}
                <div className="card" style={{ padding: '1rem', backgroundColor: 'var(--surface)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h4 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>{t('portal.recentApps')}</h4>
                    <button onClick={() => setActiveTab('applications')} style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}>{t('portal.viewAll')}</button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {applications.slice(0, 3).map(app => (
                      <div 
                        key={app.id} 
                        onClick={() => setSelectedApp(app)}
                        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem', backgroundColor: 'var(--background)', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}
                        onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--surface-border)'}
                        onMouseLeave={e => e.currentTarget.style.backgroundColor = 'var(--background)'}
                      >
                        <div>
                          <p style={{ margin: 0, fontSize: '0.8125rem', fontWeight: 600 }}>{language === 'bn' ? app.schema_snapshot.title_bn || app.schema_snapshot.title_en : app.schema_snapshot.title_en}</p>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>{app.tracking_id || t('portal.notAvailable')}</span>
                        </div>
                        <StatusBadge status={app.current_status} type={getStatusType(app.current_status)} />
                      </div>
                    ))}
                    {applications.length === 0 && (
                      <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--text-tertiary)', textAlign: 'center', padding: '1rem' }}>{t('portal.noneRecentApps')}</p>
                    )}
                  </div>
                </div>

                {/* Recent Complaints (max 3) */}
                <div className="card" style={{ padding: '1rem', backgroundColor: 'var(--surface)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h4 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>{t('portal.recentComplaints')}</h4>
                    <button onClick={() => setActiveTab('complaints')} style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}>{t('portal.viewAll')}</button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {complaints.slice(0, 3).map(comp => (
                      <div 
                        key={comp.id} 
                        onClick={() => setSelectedComplaint(comp)}
                        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem', backgroundColor: 'var(--background)', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}
                        onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--surface-border)'}
                        onMouseLeave={e => e.currentTarget.style.backgroundColor = 'var(--background)'}
                      >
                        <div>
                          <p style={{ margin: 0, fontSize: '0.8125rem', fontWeight: 600 }}>{comp.title}</p>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>Category: {comp.category}</span>
                        </div>
                        <StatusBadge status={comp.status} type={getStatusType(comp.status)} />
                      </div>
                    ))}
                    {complaints.length === 0 && (
                      <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--text-tertiary)', textAlign: 'center', padding: '1rem' }}>No recent grievances logged.</p>
                    )}
                  </div>
                </div>

              </div>
            </>
          )}

          {/* TAB 2: MY APPLICATIONS LIST */}
          {activeTab === 'applications' && (
            <div className="card" style={{ padding: '1.25rem', backgroundColor: 'var(--surface)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>My Service Applications</h3>
              {applications.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem' }}>
                  <FileText size={34} style={{ color: 'var(--text-tertiary)', marginBottom: '0.5rem' }} />
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>You haven't filed any applications yet.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {applications.map(app => (
                    <div 
                      key={app.id} 
                      onClick={() => setSelectedApp(app)}
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}
                      onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--background)'}
                      onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <div>
                        <h4 style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 700 }}>
                          {app.schema_snapshot.title_en} / {app.schema_snapshot.title_bn}
                        </h4>
                        <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.25rem' }}>
                          <span>Tracking Ref: <code>{app.tracking_id || app.id.substring(0, 8)}</code></span>
                          <span>Filed on: {new Date(app.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <StatusBadge status={app.current_status} type={getStatusType(app.current_status)} />
                        {app.current_status === 'Issued' && (
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              downloadCertificate(app.id, app.tracking_id);
                            }}
                            className="btn btn-ghost" 
                            title="Download Official Certificate"
                            style={{ padding: '0.375rem', minWidth: 'auto' }}
                          >
                            <Download size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: MY COMPLAINTS LIST */}
          {activeTab === 'complaints' && (
            <div className="card" style={{ padding: '1.25rem', backgroundColor: 'var(--surface)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>My Grievance Submissions</h3>
                <button onClick={() => setIsFileComplaintOpen(true)} className="btn btn-primary" style={{ display: 'flex', gap: '0.25rem', padding: '0.375rem 0.75rem', fontSize: '0.85rem' }}>
                  <PlusCircle size={15} /> Log Grievance
                </button>
              </div>

              {complaints.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem' }}>
                  <AlertTriangle size={34} style={{ color: 'var(--text-tertiary)', marginBottom: '0.5rem' }} />
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>You haven't submitted any complaints or grievances yet.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {complaints.map(comp => (
                    <div 
                      key={comp.id} 
                      onClick={() => setSelectedComplaint(comp)}
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}
                      onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--background)'}
                      onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <div>
                        <h4 style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 700 }}>{comp.title}</h4>
                        <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.25rem' }}>
                          <span>Category: <strong>{comp.category}</strong></span>
                          <span>Priority: <strong>{comp.priority}</strong></span>
                          <span>Anonymous: <strong>{comp.is_anonymous ? 'Yes' : 'No'}</strong></span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <StatusBadge status={comp.status} type={getStatusType(comp.status)} />
                        <Eye size={15} style={{ color: 'var(--text-tertiary)', marginLeft: '0.5rem' }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: MY SHOMAJ COMMUNITY POSTS */}
          {activeTab === 'shomaj' && (
            <div className="card" style={{ padding: '1.25rem', backgroundColor: 'var(--surface)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>My Discussion Board Threads</h3>
              {shomajPosts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem' }}>
                  <MessageSquare size={34} style={{ color: 'var(--text-tertiary)', marginBottom: '0.5rem' }} />
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>You haven't posted any discussion threads on the Shomaj board yet.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {shomajPosts.map((post: ShomajPost) => (
                    <div key={post.id} style={{ padding: '1rem', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-md)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Tag size={12} /> {post.category}</span>
                        <span>{new Date(post.created_at).toLocaleDateString()}</span>
                      </div>
                      <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>{post.content}</p>
                      <div style={{ display: 'flex', gap: '1rem', fontSize: '0.75rem', color: 'var(--text-tertiary)', borderTop: '1px solid var(--surface-border)', paddingTop: '0.5rem', marginTop: '0.25rem' }}>
                        <span>Likes: <strong>{post.like_count}</strong></span>
                        <span>Comments: <strong>{post.comment_count}</strong></span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: AGRICULTURE & CROPS */}
          {activeTab === 'agriculture' && (
            <div className="card" style={{ padding: '1.25rem', backgroundColor: 'var(--surface)', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Sprout size={24} style={{ color: 'var(--primary)' }} /> Seasonal Crop Advisory Directory
                  </h3>
                  <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>Get localized farming advice, sowing times, and harvesting calendars from agri officers.</p>
                </div>
              </div>

              {/* Weather advisory widget */}
              <div style={{ maxWidth: '100%' }}>
                <WeatherCard weather={weather} isLoading={weatherLoading} />
              </div>

              {/* Search & Filters */}
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
                  <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                  <input 
                    type="text" 
                    placeholder="Search crops by name, description..." 
                    value={cropSearch}
                    onChange={(e) => { setCropSearch(e.target.value); setCropPage(1); }}
                    className="form-control"
                    style={{ paddingLeft: '2.5rem', width: '100%', fontSize: '0.875rem' }}
                  />
                </div>
                <select 
                  value={cropSeason} 
                  onChange={(e) => { setCropSeason(e.target.value); setCropPage(1); }}
                  className="form-control"
                  style={{ minWidth: '150px', fontSize: '0.875rem' }}
                >
                  <option value="">All Seasons</option>
                  <option value="Rabi">Rabi / রবি</option>
                  <option value="Kharif-1">Kharif-1 / খরিপ-১</option>
                  <option value="Kharif-2">Kharif-2 / খরিপ-২</option>
                </select>
              </div>

              {/* Grid representation */}
              {cropsLoading ? (
                <div style={{ textAlign: 'center', padding: '3rem' }}>
                  <Clock size={32} style={{ color: 'var(--primary)', marginBottom: '0.5rem' }} />
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Loading seasonal crop advisories...</p>
                </div>
              ) : crops.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem' }}>
                  <Sprout size={32} style={{ color: 'var(--text-tertiary)', marginBottom: '0.5rem' }} />
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>No crop profiles registered matching your search filters.</p>
                </div>
              ) : (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                  gap: '1.25rem'
                }}>
                  {paginatedCrops.map((crop: any) => (
                    <div 
                      key={crop.id}
                      onClick={() => setSelectedCrop(crop)}
                      style={{
                        border: '1px solid var(--surface-border)',
                        borderRadius: 'var(--radius-lg)',
                        padding: '1.25rem',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.75rem',
                        backgroundColor: 'var(--surface-light)',
                        transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>{crop.name_en}</h4>
                          <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>{crop.name_bn}</span>
                        </div>
                        <span className="badge" style={{
                          backgroundColor: (crop.season_en.toLowerCase().includes('rabi') || crop.season_bn.includes('রবি')) ? 'var(--warning-light)' : 'var(--success-light)',
                          color: (crop.season_en.toLowerCase().includes('rabi') || crop.season_bn.includes('রবি')) ? 'var(--warning)' : 'var(--success)',
                          fontSize: '0.75rem',
                          fontWeight: 700
                        }}>
                          {crop.season_en}
                        </span>
                      </div>
                      
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'flex', flexDirection: 'column', gap: '0.25rem', borderTop: '1px solid var(--surface-border)', paddingTop: '0.5rem' }}>
                        <div>📅 <strong>Sowing:</strong> {crop.sowing_time_en} ({crop.sowing_time_bn})</div>
                        <div>🌾 <strong>Harvesting:</strong> {crop.harvesting_time_en} ({crop.harvesting_time_bn})</div>
                      </div>

                      <p style={{
                        margin: 0,
                        fontSize: '0.8125rem',
                        color: 'var(--text-secondary)',
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        lineHeight: 1.4
                      }}>
                        {crop.description_bn || crop.description_en}
                      </p>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--primary)', fontSize: '0.8125rem', fontWeight: 700, marginTop: 'auto' }}>
                        View Advisory Guidelines <ArrowRight size={14} />
                      </div>
                    </div>
                  ))}
                </div>
              )}

            </div>
          )}

          {/* DRAWER: Crop Advisory Details */}
          <Drawer
            isOpen={selectedCrop !== null}
            onClose={() => setSelectedCrop(null)}
            title={selectedCrop ? `${selectedCrop.name_en} (${selectedCrop.name_bn})` : 'Crop Advisory Guidelines'}
          >
            {selectedCrop && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', padding: '1.5rem 1rem' }}>
                
                {/* Season & Quick metadata */}
                <div style={{ padding: '1rem', backgroundColor: 'var(--surface-light)', borderRadius: 'var(--radius-md)', border: '1px solid var(--surface-border)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Season / মৌসুম</span>
                    <span className="badge" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)', fontWeight: 700, borderRadius: 'var(--radius-sm)', padding: '0.25rem 0.5rem' }}>
                      {selectedCrop.season_en} ({selectedCrop.season_bn})
                    </span>
                  </div>
                  <div style={{ borderTop: '1px solid var(--surface-border)', paddingTop: '0.75rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block' }}>Sowing Time / বপনের সময়</span>
                      <strong style={{ fontSize: '0.875rem' }}>{selectedCrop.sowing_time_en}</strong>
                      <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>{selectedCrop.sowing_time_bn}</div>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block' }}>Harvesting Time / কাটার সময়</span>
                      <strong style={{ fontSize: '0.875rem' }}>{selectedCrop.harvesting_time_en}</strong>
                      <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>{selectedCrop.harvesting_time_bn}</div>
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <h4 style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Info size={16} style={{ color: 'var(--primary)' }} /> Description / ফসলের বিবরণ
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
                    <div style={{ padding: '0.75rem', borderLeft: '3px solid var(--primary)', backgroundColor: 'var(--surface-light)', borderRadius: '0 var(--radius-sm) var(--radius-sm) 0' }}>
                      <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-primary)', whiteSpace: 'pre-line' }}>{selectedCrop.description_en}</p>
                    </div>
                    <div style={{ padding: '0.75rem', borderLeft: '3px solid var(--success)', backgroundColor: 'var(--surface-light)', borderRadius: '0 var(--radius-sm) var(--radius-sm) 0' }}>
                      <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-primary)', whiteSpace: 'pre-line' }}>{selectedCrop.description_bn}</p>
                    </div>
                  </div>
                </div>

                {/* Guidelines */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <h4 style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <BookOpen size={16} style={{ color: 'var(--primary)' }} /> Farming Guidelines / চাষাবাদ নির্দেশিকা
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
                    <div>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>English Advisory:</span>
                      <div style={{ padding: '1rem', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-md)', fontSize: '0.875rem', color: 'var(--text-primary)', whiteSpace: 'pre-line', backgroundColor: 'var(--surface)', lineHeight: 1.4 }}>
                        {selectedCrop.guidelines_en || 'No detailed English guidelines submitted.'}
                      </div>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>বাংলা পরামর্শ:</span>
                      <div style={{ padding: '1rem', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-md)', fontSize: '0.875rem', color: 'var(--text-primary)', whiteSpace: 'pre-line', backgroundColor: 'var(--surface)', lineHeight: 1.4 }}>
                        {selectedCrop.guidelines_bn || 'কোনো বাংলা পরামর্শ যুক্ত করা হয়নি।'}
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            )}
          </Drawer>

          {/* TAB 6: APPOINTMENTS */}
          {activeTab === 'appointments' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', animation: 'fadeIn 0.25s ease' }}>

              {/* Section header */}
              <div>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 0.35rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <CalendarDays size={28} style={{ color: 'var(--primary)' }} />
                  Agriculture Officer Appointments
                </h3>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9375rem' }}>
                  Book a consultation session with an Agriculture Officer for farming guidance.
                </p>
              </div>

              {/* ── Book new appointment ─────────────────────────────── */}
              <div className="glass" style={{ borderRadius: 'var(--radius-xl)', border: '1px solid var(--surface-border)', padding: '1.75rem' }}>
                <h4 style={{ margin: '0 0 1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <PlusCircle size={20} style={{ color: 'var(--primary)' }} /> Book New Appointment
                </h4>
                <form onSubmit={handleBookAppointment} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  {/* Officer selector */}
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: 600 }}>Select Officer *</label>
                    <div className="officer-picker">
                      <button
                        type="button"
                        className="form-control officer-picker-trigger"
                        onClick={() => setIsOfficerPickerOpen((open) => !open)}
                        aria-expanded={isOfficerPickerOpen}
                        aria-haspopup="listbox"
                      >
                        <span>{officers.find((officer) => officer.id === apptOfficerId)?.full_name_en || 'Choose an Agriculture Officer'}</span>
                        <ChevronDown size={18} aria-hidden="true" />
                      </button>
                      {isOfficerPickerOpen && (
                        <>
                          <button type="button" className="officer-picker-backdrop" aria-label="Close officer picker" onClick={() => setIsOfficerPickerOpen(false)} />
                          <div className="officer-picker-menu" role="listbox" aria-label="Agriculture officers">
                            <div className="officer-picker-heading">Select an Agriculture Officer</div>
                            {officers.length === 0 ? (
                              <p className="officer-picker-empty">No Agriculture Officers are available right now.</p>
                            ) : officers.map((officer) => (
                              <button
                                key={officer.id}
                                type="button"
                                role="option"
                                aria-selected={apptOfficerId === officer.id}
                                className={`officer-picker-option${apptOfficerId === officer.id ? ' is-selected' : ''}`}
                                onClick={() => {
                                  setApptOfficerId(officer.id);
                                  setApptDate('');
                                  setApptSlot('');
                                  setIsOfficerPickerOpen(false);
                                }}
                              >
                                <span>{officer.full_name_en}</span>
                                <small>{officer.full_name_bn}{!officer.has_availability ? ' · No schedule' : ''}</small>
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Date picker */}
                  {apptOfficerId && (
                    <div className="form-group">
                      <label className="form-label" style={{ fontWeight: 600 }}>Appointment Date * <span style={{ fontWeight: 400, fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>(Mon–Sat only)</span></label>
                      <input
                        type="date"
                        value={apptDate}
                        min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)}
                        onChange={e => { setApptDate(e.target.value); setApptSlot(''); }}
                        className="form-control"
                        required
                      />
                    </div>
                  )}

                  {/* Time slot grid */}
                  {apptOfficerId && apptDate && (
                    <div className="form-group">
                      <label className="form-label" style={{ fontWeight: 600 }}>Select Time Slot *</label>
                      {slotsLoading ? (
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Loading available slots...</p>
                      ) : slots.length === 0 ? (
                        <p style={{ color: 'var(--danger)', fontSize: '0.875rem', fontWeight: 600 }}>
                          No available slots for the selected date. Please try another date.
                        </p>
                      ) : (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                          {slots.map(slot => (
                            <button
                              key={slot.time_slot_start}
                              type="button"
                              disabled={!slot.is_available}
                              onClick={() => setApptSlot(slot.time_slot_start)}
                              className={apptSlot === slot.time_slot_start ? 'btn btn-primary' : 'btn btn-ghost'}
                              style={{
                                padding: '0.5rem 0.9rem',
                                fontSize: '0.875rem',
                                opacity: slot.is_available ? 1 : 0.35,
                                cursor: slot.is_available ? 'pointer' : 'not-allowed',
                                textDecoration: !slot.is_available ? 'line-through' : 'none',
                                border: '1px solid var(--surface-border)',
                                position: 'relative'
                              }}
                            >
                              {slot.time_slot_start.slice(0, 5)}
                              {!slot.is_available && (
                                <span style={{ fontSize: '0.625rem', display: 'block', color: 'var(--danger)', marginTop: '0.1rem' }}>Booked</span>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Topic */}
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: 600 }}>Consultation Topic *</label>
                    <input
                      type="text"
                      value={apptTopic}
                      onChange={e => setApptTopic(e.target.value)}
                      className="form-control"
                      placeholder="e.g. Paddy disease treatment, soil testing guidance..."
                      maxLength={200}
                      required
                    />
                  </div>

                  {/* Notes */}
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: 600 }}>Additional Notes <span style={{ fontWeight: 400, color: 'var(--text-secondary)' }}>(optional)</span></label>
                    <textarea
                      value={apptNotes}
                      onChange={e => setApptNotes(e.target.value)}
                      className="form-control"
                      rows={2}
                      placeholder="Describe your problem briefly..."
                    />
                  </div>

                  {apptError && (
                    <div style={{ padding: '0.75rem 1rem', background: '#fee2e2', color: 'var(--danger)', borderRadius: 'var(--radius-md)', fontWeight: 600, fontSize: '0.875rem' }}>
                      {apptError}
                    </div>
                  )}

                  {apptSuccess && (
                    <div style={{ padding: '0.75rem 1rem', background: 'var(--success-light)', color: 'var(--success)', borderRadius: 'var(--radius-md)', fontWeight: 600, fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <CheckCircle2 size={18} /> Appointment booked successfully! Awaiting officer confirmation.
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={bookApptMutation.isPending || !apptSlot}
                      style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700 }}
                    >
                      <CalendarDays size={18} />
                      {bookApptMutation.isPending ? 'Booking...' : 'Book Appointment'}
                    </button>
                  </div>
                </form>
              </div>

              {/* ── My appointments list ─────────────────────────────── */}
              <div>
                <h4 style={{ fontSize: '1.125rem', fontWeight: 800, margin: '0 0 1rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <Clock size={18} style={{ color: 'var(--primary)' }} /> My Appointments
                </h4>

                {myAppts.length === 0 ? (
                  <div className="glass" style={{ padding: '3rem', textAlign: 'center', borderRadius: 'var(--radius-lg)', border: '1px solid var(--surface-border)', color: 'var(--text-secondary)' }}>
                    <CalendarDays size={40} style={{ opacity: 0.3, marginBottom: '0.75rem' }} />
                    <p>You have no appointments yet. Book one above!</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {myAppts.map(appt => (
                      <div key={appt.id} className="glass" style={{ padding: '1.25rem 1.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--surface-border)', display: 'grid', gridTemplateColumns: '1fr auto', gap: '1rem', alignItems: 'center' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 700, fontSize: '1rem' }}>{appt.topic}</span>
                            <ApptStatusBadge status={appt.status} />
                          </div>
                          <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', display: 'flex', gap: '1.25rem', flexWrap: 'wrap' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                              <Calendar size={14} /> {appt.appointment_date}
                            </span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                              <Clock size={14} /> {appt.time_slot_start.slice(0, 5)} – {appt.time_slot_end.slice(0, 5)}
                            </span>
                            {appt.officer && (
                              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                <User size={14} /> {appt.officer.full_name_en}
                              </span>
                            )}
                          </div>
                          {appt.officer_notes && (
                            <div style={{ marginTop: '0.5rem', padding: '0.625rem 0.875rem', background: 'var(--surface-light)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', fontSize: '0.8125rem' }}>
                              <span style={{ fontWeight: 700, color: 'var(--primary)' }}>Officer Notes:</span> {appt.officer_notes}
                            </div>
                          )}
                        </div>
                        <div>
                          {['PENDING', 'CONFIRMED'].includes(appt.status) && (
                            <button
                              className="btn btn-ghost"
                              style={{ color: 'var(--danger)', fontSize: '0.8125rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                              onClick={() => {
                                if (window.confirm('Cancel this appointment?')) {
                                  cancelApptMutation.mutate(appt.id);
                                }
                              }}
                            >
                              <XCircle size={15} /> Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 7: NGO DIRECTORY */}
          {activeTab === 'ngos' && (
            <div className="card" style={{ padding: '1.25rem', backgroundColor: 'var(--surface)', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Building2 size={24} style={{ color: 'var(--primary)' }} /> Non-Governmental Organizations (NGOs) Directory
                </h3>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                  Browse active NGOs, support agencies, and development programs offering loans, healthcare, and aid in the Union.
                </p>
              </div>

              {/* Search & Filters */}
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
                  <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                  <input 
                    type="text" 
                    placeholder="Search by name, description, address..." 
                    value={ngoSearch}
                    onChange={(e) => { setNgoSearch(e.target.value); setNgoPage(1); }}
                    className="form-control"
                    style={{ paddingLeft: '2.5rem', width: '100%', fontSize: '0.875rem' }}
                  />
                </div>
                <select 
                  value={ngoCategory} 
                  onChange={(e) => { setNgoCategory(e.target.value); setNgoPage(1); }}
                  className="form-control"
                  style={{ minWidth: '200px', fontSize: '0.875rem' }}
                >
                  <option value="All">All Categories</option>
                  <option value="Microfinance & Loans">Microfinance & Loans</option>
                  <option value="Health & Sanitation">Health & Sanitation</option>
                  <option value="Education & Literacy">Education & Literacy</option>
                  <option value="Agriculture & Farming">Agriculture & Farming</option>
                  <option value="Disaster Relief & Aid">Disaster Relief & Aid</option>
                  <option value="Environment & Forestry">Environment & Forestry</option>
                  <option value="Human Rights & Legal Aid">Human Rights & Legal Aid</option>
                  <option value="Others">Others</option>
                </select>
              </div>

              {/* NGO list grid */}
              {ngosLoading ? (
                <div style={{ textAlign: 'center', padding: '3rem' }}>
                  <Clock size={32} style={{ color: 'var(--primary)', marginBottom: '0.5rem' }} />
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Loading NGO directories...</p>
                </div>
              ) : ngos.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem' }}>
                  <Building2 size={32} style={{ color: 'var(--text-tertiary)', marginBottom: '0.5rem' }} />
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>No registered NGOs found matching your criteria.</p>
                </div>
              ) : (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                  gap: '1.25rem'
                }}>
                  {paginatedNgos.map((ngo) => (
                    <div 
                      key={ngo.id}
                      style={{
                        border: '1px solid var(--surface-border)',
                        borderRadius: 'var(--radius-lg)',
                        padding: '1.25rem',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '0.75rem',
                        backgroundColor: 'var(--surface-light)',
                        transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.25rem' }}>
                          <span className="badge" style={{ fontSize: '0.6875rem', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', padding: '0.2rem 0.45rem', fontWeight: 700 }}>
                            {ngo.category}
                          </span>
                        </div>
                        
                        <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>{ngo.name_en}</h4>
                        <h5 style={{ margin: '0.1rem 0 0.5rem 0', fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{ngo.name_bn}</h5>
                        
                        <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                          {ngo.description_en}
                        </p>
                        
                        <p style={{ margin: '0.25rem 0 0.5rem 0', fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.45, fontStyle: 'italic' }}>
                          {ngo.description_bn}
                        </p>
                      </div>

                      <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'flex', flexDirection: 'column', gap: '0.35rem', borderTop: '1px solid var(--surface-border)', paddingTop: '0.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.35rem' }}>
                          <MapPin size={12} style={{ flexShrink: 0, marginTop: '2px' }} />
                          <span><strong>Address:</strong> {ngo.office_address_en} ({ngo.office_address_bn})</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <Phone size={12} />
                          <span><strong>Phone:</strong> {ngo.phone}</span>
                        </div>
                        {ngo.email && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <Mail size={12} />
                            <span><strong>Email:</strong> {ngo.email}</span>
                          </div>
                        )}
                        {ngo.contact_person_en && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <User size={12} />
                            <span><strong>Contact:</strong> {ngo.contact_person_en} ({ngo.contact_person_bn})</span>
                          </div>
                        )}
                      </div>

                      {ngo.website && (
                        <a 
                          href={ngo.website} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="btn btn-secondary" 
                          style={{ fontSize: '0.75rem', paddingBlock: '0.35rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem', marginTop: '0.5rem' }}
                        >
                          Visit Website <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {ngos.length > 0 && (
                <Pagination
                  currentPage={ngoPage}
                  totalPages={Math.max(1, Math.ceil(ngos.length / ngoItemsPerPage))}
                  onPageChange={setNgoPage}
                  totalItems={ngos.length}
                  itemsPerPage={ngoItemsPerPage}
                />
              )}
            </div>
          )}

          {/* TAB 8: EMERGENCY CONTACT DIRECTORY */}
          {activeTab === 'emergencies' && (
            <div className="card animate-fade-in" style={{ padding: '1.25rem', backgroundColor: 'var(--surface)', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--danger)' }}>
                  <PhoneCall size={24} /> Union Emergency Helplines / জরুরি যোগাযোগ ডিরেক্টরি
                </h3>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                  Direct one-tap contact lines for local disaster management, fire service brigades, hospitals, and police hotlines.
                </p>
              </div>

              {/* Search & Filters */}
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
                  <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                  <input 
                    type="text" 
                    placeholder="Search helplines by name, phone number..." 
                    value={emergencySearch}
                    onChange={(e) => { setEmergencySearch(e.target.value); setEmergencyPage(1); }}
                    className="form-control"
                    style={{ paddingLeft: '2.5rem', width: '100%', fontSize: '0.875rem' }}
                  />
                </div>
                <select 
                  value={emergencyCategory} 
                  onChange={(e) => { setEmergencyCategory(e.target.value); setEmergencyPage(1); }}
                  className="form-control"
                  style={{ minWidth: '200px', fontSize: '0.875rem' }}
                >
                  <option value="All">All Helplines</option>
                  <option value="Fire Service">Fire Service</option>
                  <option value="Police & Security">Police & Security</option>
                  <option value="Hospital & Ambulance">Hospital & Ambulance</option>
                  <option value="Disaster Management Helpline">Disaster Management Helpline</option>
                  <option value="Union Parishad Helpline">Union Parishad Helpline</option>
                  <option value="Other Helplines">Other Helplines</option>
                </select>
              </div>

              {/* Grid representing hotlines */}
              {contactsLoading ? (
                <div style={{ textAlign: 'center', padding: '3rem' }}>
                  <Clock size={32} style={{ color: 'var(--primary)', marginBottom: '0.5rem' }} />
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Loading directory contacts...</p>
                </div>
              ) : emergencyContacts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem' }}>
                  <Phone size={32} style={{ color: 'var(--text-tertiary)', marginBottom: '0.5rem' }} />
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>No helpline records found matching search filters.</p>
                </div>
              ) : (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                  gap: '1.25rem'
                }}>
                  {paginatedEmergencyContacts.map((contact) => (
                    <div 
                      key={contact.id}
                      style={{
                        border: '1px solid var(--danger-light)',
                        borderRadius: 'var(--radius-lg)',
                        padding: '1.25rem',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '1rem',
                        backgroundColor: 'var(--surface-light)',
                        boxShadow: '0 2px 8px rgba(239, 68, 68, 0.04)',
                        transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(239, 68, 68, 0.08)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 2px 8px rgba(239, 68, 68, 0.04)';
                      }}
                    >
                      <div>
                        <span className="badge" style={{ fontSize: '0.6875rem', backgroundColor: 'var(--danger-light)', color: 'var(--danger)', padding: '0.2rem 0.45rem', fontWeight: 700, marginBottom: '0.5rem', display: 'inline-block' }}>
                          {contact.category}
                        </span>
                        <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>{contact.name_en}</h4>
                        <h5 style={{ margin: '0.1rem 0 0.5rem 0', fontSize: '0.875rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{contact.name_bn}</h5>
                      </div>

                      {/* Call Action prioritizes mobile tel layout */}
                      <a 
                        href={`tel:${contact.phone}`} 
                        className="btn btn-danger" 
                        style={{ 
                          width: '100%', 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center', 
                          gap: '0.5rem', 
                          fontWeight: 800, 
                          fontSize: '1rem', 
                          paddingBlock: '0.625rem',
                          boxShadow: 'var(--shadow-sm)'
                        }}
                      >
                        <PhoneCall size={16} /> Call {contact.phone}
                      </a>
                    </div>
                  ))}
                </div>
              )}
              {emergencyContacts.length > 0 && (
                <Pagination
                  currentPage={emergencyPage}
                  totalPages={Math.max(1, Math.ceil(emergencyContacts.length / emergencyItemsPerPage))}
                  onPageChange={setEmergencyPage}
                  totalItems={emergencyContacts.length}
                  itemsPerPage={emergencyItemsPerPage}
                />
              )}

            </div>
          )}

          {/* TAB 9: EVENTS DIRECTORY & REGISTRATION */}
          {activeTab === 'events' && (
            <div className="card animate-fade-in" style={{ padding: '1.25rem', backgroundColor: 'var(--surface)', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Calendar size={24} style={{ color: 'var(--primary)' }} /> Union Public Forums & Events / ইউনিয়ন ইভেন্ট ও সভা
                </h3>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                  Participate in open discussions, health campaigns, agricultural training, and planning workshops scheduled by the Parishad.
                </p>
              </div>

              {/* Event list grid */}
              {eventsLoading ? (
                <div style={{ textAlign: 'center', padding: '3rem' }}>
                  <Clock size={32} style={{ color: 'var(--primary)', marginBottom: '0.5rem' }} />
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Loading scheduled events...</p>
                </div>
              ) : events.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem' }}>
                  <Calendar size={32} style={{ color: 'var(--text-tertiary)', marginBottom: '0.5rem' }} />
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>No upcoming events scheduled at this time.</p>
                </div>
              ) : (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                  gap: '1.25rem'
                }}>
                  {paginatedEvents.map((evt) => {
                    const eventTimeStr = new Date(evt.event_date).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    });
                    const hasCapacity = evt.max_participants ? evt.registration_count < evt.max_participants : true;
                    
                    return (
                      <div 
                        key={evt.id}
                        style={{
                          border: '1px solid var(--surface-border)',
                          borderRadius: 'var(--radius-lg)',
                          padding: '1.25rem',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '1rem',
                          backgroundColor: 'var(--surface-light)',
                          transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateY(-2px)';
                          e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.boxShadow = 'none';
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.25rem' }}>
                            <span className="badge" style={{ fontSize: '0.6875rem', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', padding: '0.2rem 0.45rem', fontWeight: 700 }}>
                              👥 {evt.registration_count} / {evt.max_participants || 'Unlimited'}
                            </span>
                            {evt.is_registered_by_me && (
                              <span className="badge badge-success" style={{ fontSize: '0.65rem' }}>✓ Registered</span>
                            )}
                          </div>
                          
                          <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>{evt.title_en}</h4>
                          <h5 style={{ margin: '0.1rem 0 0.5rem 0', fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{evt.title_bn}</h5>
                          
                          <p style={{ margin: '0.5rem 0', fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                            {evt.description_en}
                          </p>
                          <p style={{ margin: '0.5rem 0', fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.45, fontStyle: 'italic' }}>
                            {evt.description_bn}
                          </p>
                        </div>

                        <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'flex', flexDirection: 'column', gap: '0.35rem', borderTop: '1px solid var(--surface-border)', paddingTop: '0.5rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <Clock size={12} />
                            <span><strong>Scheduled:</strong> {eventTimeStr}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.35rem' }}>
                            <MapPin size={12} style={{ flexShrink: 0, marginTop: '2px' }} />
                            <span><strong>Venue:</strong> {evt.location_en} ({evt.location_bn})</span>
                          </div>
                        </div>

                        <div style={{ borderTop: '1px solid var(--surface-border)', paddingTop: '0.75rem', marginTop: '0.5rem' }}>
                          {evt.is_registered_by_me ? (
                            <button
                              onClick={() => {
                                if (window.confirm('Cancel your registration for this event?')) {
                                  cancelEventRegistrationMutation.mutate(evt.id);
                                }
                              }}
                              className="btn btn-ghost"
                              style={{ width: '100%', fontSize: '0.8125rem', color: 'var(--danger)', paddingBlock: '0.5rem', border: '1px solid rgba(239, 68, 68, 0.2)' }}
                              disabled={cancelEventRegistrationMutation.isPending}
                            >
                              {cancelEventRegistrationMutation.isPending ? 'Cancelling...' : 'Cancel Registration'}
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                registerEventMutation.mutate(evt.id);
                              }}
                              className="btn btn-primary"
                              style={{ width: '100%', fontSize: '0.8125rem', paddingBlock: '0.5rem' }}
                              disabled={registerEventMutation.isPending || !hasCapacity}
                            >
                              {!hasCapacity 
                                ? 'Event Capacity Reached' 
                                : registerEventMutation.isPending 
                                  ? 'Registering...' 
                                  : 'Register for Event / অংশ নিন'}
                            </button>
                          )}
                        </div>

                      </div>
                    );
                  })}
                </div>
              )}
              {events.length > 0 && (
                <Pagination
                  currentPage={eventPage}
                  totalPages={Math.max(1, Math.ceil(events.length / eventItemsPerPage))}
                  onPageChange={setEventPage}
                  totalItems={events.length}
                  itemsPerPage={eventItemsPerPage}
                />
              )}
            </div>
          )}

          {/* TAB 10: OPINION POLLS & SURVEYS */}
          {activeTab === 'surveys' && (
            <div className="card animate-fade-in" style={{ padding: '1.25rem', backgroundColor: 'var(--surface)', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <BarChart3 size={24} style={{ color: 'var(--primary)' }} /> Union Opinion Polls & Surveys / ইউনিয়ন জরিপ ও মতামত
                </h3>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                  Share your voice on local community development plans, infrastructure scheduling, and public service budgets.
                </p>
              </div>

              {/* Surveys listing */}
              {surveysLoading ? (
                <div style={{ textAlign: 'center', padding: '3rem' }}>
                  <Clock size={32} style={{ color: 'var(--primary)', marginBottom: '0.5rem' }} />
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Loading polls...</p>
                </div>
              ) : surveys.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem' }}>
                  <BarChart3 size={32} style={{ color: 'var(--text-tertiary)', marginBottom: '0.5rem' }} />
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>No active public surveys at this time.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {paginatedSurveys.map((survey) => {
                    const hasExpired = survey.expires_at ? new Date(survey.expires_at) < new Date() : false;
                    const canVote = !survey.is_voted_by_me && !hasExpired;

                    return (
                      <div 
                        key={survey.id}
                        style={{
                          border: '1px solid var(--surface-border)',
                          borderRadius: 'var(--radius-lg)',
                          padding: '1.5rem',
                          backgroundColor: 'var(--surface-light)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '1.25rem'
                        }}
                      >
                        {/* Title Section */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                          <div>
                            <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>{survey.title_en}</h4>
                            <h5 style={{ margin: '0.1rem 0 0.5rem 0', fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{survey.title_bn}</h5>
                            <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                              {survey.description_en}
                            </p>
                          </div>
                          
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.35rem' }}>
                            <span className="badge" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)', fontWeight: 700 }}>
                              🗳️ {survey.response_count} Responses
                            </span>
                            {survey.is_voted_by_me && (
                              <span className="badge badge-success">✓ Already Voted</span>
                            )}
                            {hasExpired && (
                              <span className="badge badge-danger">Expired / Closed</span>
                            )}
                          </div>
                        </div>

                        {/* Questions list */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', borderTop: '1px solid var(--surface-border)', paddingTop: '1rem' }}>
                          {survey.questions.map((question, qIdx) => {
                            const selectedOption = selectedVoteAnswers[question.id];
                            return (
                              <div key={question.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                <div style={{ fontWeight: 750, fontSize: '0.875rem' }}>
                                  Q{qIdx + 1}. {question.question_text_en} / {question.question_text_bn}
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', paddingLeft: '0.5rem' }}>
                                  {question.options.map((opt) => {
                                    const isChecked = selectedOption === opt.id;
                                    return (
                                      <label 
                                        key={opt.id}
                                        style={{ 
                                          display: 'flex', 
                                          alignItems: 'center', 
                                          gap: '0.5rem', 
                                          fontSize: '0.8125rem',
                                          cursor: canVote ? 'pointer' : 'not-allowed',
                                          opacity: canVote ? 1 : 0.75,
                                          padding: '0.35rem 0.5rem',
                                          borderRadius: 'var(--radius-sm)',
                                          backgroundColor: isChecked ? 'var(--background)' : 'transparent',
                                          border: isChecked ? '1px solid var(--primary-light)' : '1px solid transparent'
                                        }}
                                      >
                                        <input 
                                          type="radio" 
                                          name={`q-${question.id}`} 
                                          checked={isChecked}
                                          disabled={!canVote}
                                          onChange={() => {
                                            if (canVote) {
                                              setSelectedVoteAnswers({
                                                ...selectedVoteAnswers,
                                                [question.id]: opt.id
                                              });
                                            }
                                          }}
                                          style={{ cursor: canVote ? 'pointer' : 'not-allowed' }}
                                        />
                                        <span>{opt.option_text_en} / {opt.option_text_bn}</span>
                                      </label>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Submit bar */}
                        {canVote ? (
                          <div style={{ borderTop: '1px solid var(--surface-border)', paddingTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
                            <button
                              onClick={() => {
                                // Check if all questions are answered
                                const unanswered = survey.questions.filter(q => !selectedVoteAnswers[q.id]);
                                if (unanswered.length > 0) {
                                  alert('Please answer all questions before submitting.');
                                  return;
                                }

                                const payload = {
                                  answers: survey.questions.map(q => ({
                                    question_id: q.id,
                                    option_id: selectedVoteAnswers[q.id]
                                  }))
                                };

                                voteSurveyMutation.mutate({ surveyId: survey.id, payload });
                              }}
                              className="btn btn-primary"
                              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}
                              disabled={voteSurveyMutation.isPending}
                            >
                              {voteSurveyMutation.isPending ? 'Submitting...' : 'Submit Responses / ভোট দিন'}
                            </button>
                          </div>
                        ) : (
                          <div style={{ padding: '0.75rem 1rem', backgroundColor: 'var(--surface-light)', borderRadius: 'var(--radius-md)', border: '1px solid var(--surface-border)', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                            <Info size={16} style={{ color: 'var(--text-secondary)' }} />
                            <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                              {survey.is_voted_by_me 
                                ? 'You have already recorded your vote in this feedback poll to prevent duplicate voting.' 
                                : 'This survey has expired and is closed to new citizen responses.'}
                            </p>
                          </div>
                        )}

                      </div>
                    );
                  })}
                </div>
              )}
              {surveys.length > 0 && (
                <Pagination
                  currentPage={surveyPage}
                  totalPages={Math.max(1, Math.ceil(surveys.length / surveyItemsPerPage))}
                  onPageChange={setSurveyPage}
                  totalItems={surveys.length}
                  itemsPerPage={surveyItemsPerPage}
                />
              )}

            </div>
          )}

          {/* TAB 11: DEVELOPMENT PROJECTS DIRECTORY */}
          {activeTab === 'projects' && (
            <div className="card animate-fade-in" style={{ padding: '1.25rem', backgroundColor: 'var(--surface)', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Building size={24} style={{ color: 'var(--primary)' }} /> Union Development Schemes / স্থানীয় উন্নয়ন প্রকল্পসমূহ
                </h3>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                  Monitor public work projects, budgets, execution contractors, and chronological milestone updates posted by the Parishad.
                </p>
              </div>

              {/* Projects list grid */}
              {projectsLoading ? (
                <div style={{ textAlign: 'center', padding: '3rem' }}>
                  <Clock size={32} style={{ color: 'var(--primary)', marginBottom: '0.5rem' }} />
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Loading project records...</p>
                </div>
              ) : projects.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem' }}>
                  <Building size={32} style={{ color: 'var(--text-tertiary)', marginBottom: '0.5rem' }} />
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>No community development projects registered at this time.</p>
                </div>
              ) : (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                  gap: '1.25rem'
                }}>
                  {projects.map((proj) => {
                    const formattedBudget = new Intl.NumberFormat('en-BD', { style: 'currency', currency: 'BDT', maximumFractionDigits: 0 }).format(proj.budget);
                    const formattedStart = new Date(proj.start_date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
                    const formattedEnd = new Date(proj.end_date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
                    
                    return (
                      <div 
                        key={proj.id}
                        style={{
                          border: '1px solid var(--surface-border)',
                          borderRadius: 'var(--radius-lg)',
                          padding: '1.25rem',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '1rem',
                          backgroundColor: 'var(--surface-light)',
                          transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateY(-2px)';
                          e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.boxShadow = 'none';
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                            <span className="badge" style={{ fontSize: '0.6875rem', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', padding: '0.2rem 0.45rem', fontWeight: 700 }}>
                              {proj.status}
                            </span>
                            <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--primary)' }}>
                              {proj.progress}% Done
                            </span>
                          </div>

                          <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>{proj.title_en}</h4>
                          <h5 style={{ margin: '0.1rem 0 0.5rem 0', fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{proj.title_bn}</h5>
                          
                          <p style={{ margin: '0.5rem 0', fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                            {proj.description_en}
                          </p>
                          <p style={{ margin: '0.5rem 0', fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.45, fontStyle: 'italic' }}>
                            {proj.description_bn}
                          </p>
                        </div>

                        {/* Progress Bar */}
                        <div style={{ width: '100%', height: '6px', backgroundColor: 'var(--background)', borderRadius: '999px', overflow: 'hidden' }}>
                          <div style={{ width: `${proj.progress}%`, height: '100%', backgroundColor: 'var(--primary)' }} />
                        </div>

                        <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'flex', flexDirection: 'column', gap: '0.35rem', borderTop: '1px solid var(--surface-border)', paddingTop: '0.5rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <DollarSign size={12} />
                            <span><strong>Budget:</strong> {formattedBudget}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <MapPin size={12} />
                            <span><strong>Location:</strong> {proj.location_en} ({proj.location_bn})</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <Calendar size={12} />
                            <span><strong>Timeline:</strong> {formattedStart} to {formattedEnd}</span>
                          </div>
                          {proj.contractor_name_en && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                              <Building size={12} />
                              <span><strong>Contractor:</strong> {proj.contractor_name_en}</span>
                            </div>
                          )}
                        </div>

                        <div style={{ borderTop: '1px solid var(--surface-border)', paddingTop: '0.75rem', marginTop: '0.5rem' }}>
                          <button
                            onClick={() => setSelectedPublicProjectTimeline(proj)}
                            className="btn btn-secondary"
                            style={{ width: '100%', fontSize: '0.8125rem', paddingBlock: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }}
                          >
                            <TrendingUp size={14} /> Progress Updates Timeline
                          </button>
                        </div>

                      </div>
                    );
                  })}
                </div>
              )}

            </div>
          )}

        </section>


      </div>

      {/* MODAL: File New Complaint */}
      <Modal
        isOpen={isFileComplaintOpen}
        onClose={() => {
          setIsFileComplaintOpen(false);
          setComplaintError('');
        }}
        title="Submit Union Grievance / Complaint"
      >
        {complaintSuccess ? (
          <div style={{ textAlign: 'center', padding: '1rem' }}>
            <CheckCircle2 size={34} style={{ color: 'var(--success)', margin: '0 auto 0.5rem' }} />
            <p style={{ fontWeight: 700 }}>Submission Successful!</p>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>Your complaint is registered and queued for status classification.</p>
          </div>
        ) : (
          <form onSubmit={handleComplaintSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            
            <div>
              <label htmlFor="comp-title" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Complaint Title / Issue</label>
              <input
                id="comp-title"
                type="text"
                value={complaintTitle}
                onChange={e => setComplaintTitle(e.target.value)}
                placeholder="E.g. Damaged water pipeline or local road repair needed..."
                style={{ width: '100%', padding: '0.5rem', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)', fontSize: '0.875rem' }}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label htmlFor="comp-cat" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Category</label>
                <select
                  id="comp-cat"
                  value={complaintCategory}
                  onChange={e => setComplaintCategory(e.target.value)}
                  style={{ width: '100%', padding: '0.5rem', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)', fontSize: '0.875rem' }}
                >
                  <option value="Roads & Transport">Roads & Transport</option>
                  <option value="Electricity & Water">Electricity & Water</option>
                  <option value="Waste Management">Waste Management</option>
                  <option value="Public Nuisance">Public Nuisance</option>
                  <option value="Healthcare">Healthcare</option>
                  <option value="Safety & Security">Safety & Security</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label htmlFor="comp-priority" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Priority Level</label>
                <select
                  id="comp-priority"
                  value={complaintPriority}
                  onChange={e => setComplaintPriority(e.target.value)}
                  style={{ width: '100%', padding: '0.5rem', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)', fontSize: '0.875rem' }}
                >
                  <option value="Low">Low Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="High">High Priority</option>
                  <option value="Critical">Critical Priority</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: '0.75rem' }}>
              <div>
                <label htmlFor="comp-ward" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Ward Number</label>
                <select
                  id="comp-ward"
                  value={complaintWard}
                  onChange={e => setComplaintWard(Number(e.target.value))}
                  style={{ width: '100%', padding: '0.5rem', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)', fontSize: '0.875rem' }}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(w => (
                    <option key={w} value={w}>Ward {w}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="comp-loc" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Specific Location / Village</label>
                <input
                  id="comp-loc"
                  type="text"
                  value={complaintLocation}
                  onChange={e => setComplaintLocation(e.target.value)}
                  placeholder="E.g. South Para or near primary school..."
                  style={{ width: '100%', padding: '0.5rem', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)', fontSize: '0.875rem' }}
                />
              </div>
            </div>

            <div>
              <label htmlFor="comp-desc" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Detailed Description</label>
              <textarea
                id="comp-desc"
                value={complaintDesc}
                onChange={e => setComplaintDesc(e.target.value)}
                placeholder="Describe the complaint in detail, listing impacts, exact spots, or references..."
                style={{ width: '100%', padding: '0.5rem', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-sm)', minHeight: '5rem', backgroundColor: 'var(--surface)', color: 'var(--text-primary)', fontSize: '0.875rem', resize: 'vertical' }}
                required
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
              <input
                id="comp-anon"
                type="checkbox"
                checked={complaintAnonymous}
                onChange={e => setComplaintAnonymous(e.target.checked)}
                style={{ width: '15px', height: '15px', cursor: 'pointer' }}
              />
              <label htmlFor="comp-anon" style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <Shield size={14} /> Submit anonymously (hide profile name from moderators)
              </label>
            </div>

            {complaintError && (
              <p style={{ fontSize: '0.8rem', color: 'var(--danger)', margin: 0 }}>⚠️ {complaintError}</p>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
              <button 
                type="button" 
                onClick={() => setIsFileComplaintOpen(false)} 
                className="btn btn-secondary"
                style={{ padding: '0.5rem 1rem' }}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={createComplaintMutation.isPending} 
                className="btn btn-primary"
                style={{ padding: '0.5rem 1rem' }}
              >
                File Grievance
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* DRAWER: Complaint Details & Chronological Timeline */}
      <Drawer
        isOpen={!!selectedComplaint}
        onClose={() => setSelectedComplaint(null)}
        title="Grievance Review Details"
        width="450px"
      >
        {selectedComplaint && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            
            {/* Header info card */}
            <div style={{ padding: '1rem', backgroundColor: 'var(--background)', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-lg)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Grievance Priority</span>
                <div style={{ marginTop: '0.25rem' }}>
                  <StatusBadge status={selectedComplaint.priority} type={PRIORITY_COLOR_MAP[selectedComplaint.priority]} />
                </div>
              </div>
              <StatusBadge status={selectedComplaint.status} type={getStatusType(selectedComplaint.status)} />
            </div>

            {/* Complaint details */}
            <div className="card" style={{ padding: '1rem', backgroundColor: 'var(--surface)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <h4 style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 800 }}>{selectedComplaint.title}</h4>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                {selectedComplaint.description}
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--text-tertiary)', borderTop: '1px solid var(--surface-border)', paddingTop: '0.5rem', marginTop: '0.25rem' }}>
                <div><strong>Category:</strong> {selectedComplaint.category}</div>
                <div><strong>Ward Number:</strong> {selectedComplaint.ward_number}</div>
                <div><strong>Location:</strong> {selectedComplaint.location || 'N/A'}</div>
                <div><strong>Assignee Officer:</strong> {selectedComplaint.assigned_officer?.profile?.full_name_en || 'Unassigned'}</div>
              </div>
            </div>

            {/* Timeline trail logs */}
            <div>
              <h4 style={{ fontSize: '0.8125rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)', marginBottom: '0.75rem', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.375rem' }}>
                Audit Timeline Logs
              </h4>
              {timelineLoading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '1rem' }}>
                  <Clock className="pi-spin" size={18} />
                </div>
              ) : timeline.length === 0 ? (
                <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--text-tertiary)' }}>No audits recorded.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {timeline.map((item, idx) => (
                    <div 
                      key={item.id} 
                      style={{ 
                        padding: '0.5rem 0.75rem', 
                        backgroundColor: 'var(--surface)', 
                        borderLeft: '2px solid var(--primary)', 
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.8125rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.125rem'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                        <strong>{item.status}</strong>
                        <span style={{ fontSize: '0.6875rem', color: 'var(--text-tertiary)' }}>
                          {new Date(item.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      {item.notes && <p style={{ margin: '0.25rem 0 0', color: 'var(--text-secondary)' }}>{item.notes}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}
      </Drawer>

      {/* DRAWER: Application Details & Timeline & Payment Completion */}
      <Drawer
        isOpen={!!selectedApp}
        onClose={() => setSelectedApp(null)}
        title="Application Review & Payment Status"
        width="480px"
      >
        {selectedApp && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {/* Header info - Tracking ID */}
            <div style={{ padding: '1rem', backgroundColor: 'var(--primary-light)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--primary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Application Tracking ID</span>
                <p style={{ margin: '0.125rem 0 0', fontWeight: 800, fontSize: '1rem', fontFamily: 'monospace', color: 'var(--primary)', letterSpacing: '0.08em' }}>
                  {selectedApp.tracking_id || selectedApp.id.substring(0, 12).toUpperCase()}
                </p>
              </div>
              <StatusBadge status={selectedApp.current_status} type={getStatusType(selectedApp.current_status)} />
            </div>

            {/* Certificate Ready Banner */}
            {selectedApp.certificate && (
              <div style={{
                padding: '1rem 1.25rem',
                background: 'linear-gradient(135deg, rgba(5,150,105,0.08) 0%, rgba(16,185,129,0.04) 100%)',
                border: '1.5px solid rgba(5,150,105,0.3)',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem'
              }}>
                <div>
                  <div style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.2rem' }}>
                    🎓 Official Certificate Ready
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    Cert No: <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>{selectedApp.certificate.certificate_number}</strong>
                    &nbsp;·&nbsp;Issued {new Date(selectedApp.certificate.issued_at).toLocaleDateString()}
                  </div>
                </div>
                <button
                  onClick={() => downloadCertificate(selectedApp.id, selectedApp.tracking_id || '')}
                  className="btn btn-primary"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', paddingBlock: '0.5rem', paddingInline: '1rem', fontSize: '0.875rem', flexShrink: 0 }}
                >
                  <Download size={15} />
                  Download
                </button>
              </div>
            )}

            {/* Complete Payment instructions section */}
            {(selectedApp.current_status === 'Payment Pending' ||
              selectedApp.current_status === 'Payment Rejected') &&
              selectedApp.schema_snapshot?.fee_amount > 0 && (
                <div>
                  <h4 style={{ fontSize: '0.8125rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)', marginBottom: '1rem', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.375rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    💳 Complete Service Payment
                  </h4>
                  <PaymentInstructions
                    applicationId={selectedApp.id}
                    feeAmount={selectedApp.schema_snapshot.fee_amount}
                    trackingId={selectedApp.tracking_id}
                    currentStatus={selectedApp.current_status}
                    rejectionReason={
                      selectedApp.history
                        .filter(h => h.new_status === 'Payment Rejected')
                        .slice(-1)[0]?.comment ?? null
                    }
                    onSuccess={() => {
                      setSelectedApp(null);
                      queryClient.invalidateQueries({ queryKey: ['citizen-applications'] });
                    }}
                  />
                </div>
              )}

            {/* Premium Seal preview for Completed applications */}
            {selectedApp.current_status === 'Issued' && (
              <div style={{
                border: '2px double var(--primary)',
                padding: '1.5rem',
                backgroundColor: '#fff',
                color: '#1e293b',
                borderRadius: 'var(--radius-lg)',
                boxShadow: 'var(--shadow-md)',
                position: 'relative',
                fontFamily: 'serif'
              }}>
                <div style={{ textAlign: 'center', marginBottom: '1rem', borderBottom: '1.5px solid var(--primary)', paddingBottom: '0.75rem' }}>
                  <h5 style={{ margin: 0, fontSize: '0.875rem', color: 'var(--primary)', fontWeight: 800 }}>UNION PARISHAD DIGITAL CERTIFICATE</h5>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.5625rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b' }}>Government of the People's Republic of Bangladesh</p>
                </div>
                
                <p style={{ fontSize: '0.75rem', margin: '0.5rem 0', lineHeight: 1.5, textAlign: 'justify' }}>
                  This is to certify that the application for <strong>{selectedApp.schema_snapshot?.title_en}</strong> submitted by 
                  <strong> {user?.profile?.full_name_en || 'Citizen Applicant'}</strong> has been reviewed, approved, and officially signed by the Union Parishad administrative officer.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.6875rem', marginTop: '1rem', borderTop: '1px dashed #cbd5e1', paddingTop: '0.5rem', color: '#475569' }}>
                  <div><strong>Certificate ID:</strong> {selectedApp.certificate?.certificate_number || selectedApp.tracking_id}</div>
                  <div><strong>Issue Date:</strong> {selectedApp.certificate ? new Date(selectedApp.certificate.issued_at).toLocaleDateString() : new Date(selectedApp.updated_at).toLocaleDateString()}</div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '1.5rem' }}>
                  <div>
                    {selectedApp.certificate?.qr_code_url ? (
                      <img 
                        src={selectedApp.certificate.qr_code_url} 
                        alt="Verification QR Code" 
                        style={{ width: '72px', height: '72px', padding: '4px', objectFit: 'contain', imageRendering: 'pixelated', backgroundColor: '#fff', borderRadius: 'var(--radius-sm)', border: '1px solid #94a3b8' }}
                      />
                    ) : (
                      <div style={{ width: '72px', minHeight: '72px', padding: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', backgroundColor: '#f8fafc', borderRadius: 'var(--radius-sm)', border: '1px solid #cbd5e1', color: '#64748b', fontFamily: 'sans-serif', fontSize: '0.625rem', lineHeight: 1.35 }}>
                        QR will be ready with the certificate
                      </div>
                    )}
                  </div>
                  <div style={{ textAlign: 'center', minWidth: '140px' }}>
                    <span style={{ display: 'block', fontFamily: "'Segoe Print', 'Bradley Hand', 'Brush Script MT', cursive", fontSize: '1rem', fontWeight: 500, color: '#174940', transform: 'rotate(-4deg) skewX(-6deg)', letterSpacing: '0.04em', marginBottom: '0.4rem' }}>Abbas Mia</span>
                    <span style={{ fontSize: '0.5625rem', color: '#64748b', display: 'block' }}>Chairman, Furfuri Nagar Union Parishad</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.25rem' }}>
                  <button 
                    onClick={() => window.print()} 
                    className="btn btn-ghost" 
                    style={{ flex: 1, paddingBlock: '0.375rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem', border: '1px solid var(--surface-border)', color: 'var(--text-secondary)' }}
                  >
                    <Printer size={12} />
                    <span>Print Seal</span>
                  </button>
                  <button 
                    onClick={() => downloadCertificate(selectedApp.id, selectedApp.tracking_id || '')} 
                    className="btn btn-primary" 
                    style={{ flex: 1, paddingBlock: '0.375rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}
                  >
                    <Download size={12} />
                    <span>Download PDF</span>
                  </button>
                </div>
              </div>
            )}

            {/* Service snapshot details */}
            <div className="card" style={{ padding: '1rem', backgroundColor: 'var(--background)', border: '1px solid var(--surface-border)' }}>
              <h4 style={{ fontSize: '0.9375rem', fontWeight: 700, margin: '0 0 0.5rem' }}>
                {selectedApp.schema_snapshot?.title_en} / {selectedApp.schema_snapshot?.title_bn}
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                <div><strong>Fee:</strong> {selectedApp.schema_snapshot?.fee_amount > 0 ? `${selectedApp.schema_snapshot.fee_amount} BDT` : 'Free'}</div>
                <div><strong>Processing:</strong> {selectedApp.schema_snapshot?.processing_time || 'Instant'}</div>
              </div>
            </div>

            {/* Submitted Form Values snapshot */}
            <div>
              <h4 style={{ fontSize: '0.8125rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)', marginBottom: '0.75rem', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.375rem' }}>
                Submitted Form Values
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {selectedApp.schema_snapshot?.fields.map(field => {
                  const val = selectedApp.submitted_values[field.name];
                  return (
                    <div key={field.name} style={{ display: 'grid', gridTemplateColumns: '1.5fr 2fr', gap: '0.5rem', fontSize: '0.8125rem' }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{field.label_en}:</span>
                      <span style={{ wordBreak: 'break-all' }}>{val !== undefined && val !== null ? String(val) : 'N/A'}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Status Timeline History */}
            <div>
              <h4 style={{ fontSize: '0.8125rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)', marginBottom: '1rem', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.375rem' }}>
                Application History
              </h4>
              <ApplicationTimeline
                history={selectedApp.history}
                variant="citizen"
                emptyText="No status updates recorded yet."
              />
            </div>

          </div>
        )}
      </Drawer>

      {/* Project Progress Timeline Drawer (Citizen View) */}
      <Drawer
        isOpen={selectedPublicProjectTimeline !== null}
        onClose={() => setSelectedPublicProjectTimeline(null)}
        title={selectedPublicProjectTimeline ? `Project Milestones: ${selectedPublicProjectTimeline.title_en}` : 'Timeline Updates'}
      >
        <div style={{ padding: '1.25rem 1rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          <div style={{ padding: '1rem', backgroundColor: 'var(--surface-light)', borderRadius: 'var(--radius-md)', border: '1px solid var(--surface-border)', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <TrendingUp size={20} style={{ color: 'var(--primary)', flexShrink: 0 }} />
            <div>
              <h4 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 800 }}>Project Status</h4>
              <p style={{ fontSize: '0.75rem', margin: '0.1rem 0 0 0', color: 'var(--text-secondary)' }}>
                Current Progress: <strong>{selectedPublicProjectTimeline?.progress}%</strong> — Status: <strong>{selectedPublicProjectTimeline?.status}</strong>
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 800 }}>Chrono-Updates Timeline</h4>
            
            {!selectedPublicProjectTimeline?.timeline_updates || selectedPublicProjectTimeline.timeline_updates.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.8125rem', textAlign: 'center', paddingBlock: '1rem' }}>
                No progress milestones recorded for this project yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', borderLeft: '2px solid var(--surface-border)', paddingLeft: '1rem', marginLeft: '0.5rem' }}>
                {selectedPublicProjectTimeline.timeline_updates.map(update => {
                  const updateDate = new Date(update.updated_at).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  });
                  return (
                    <div key={update.id} style={{ position: 'relative', fontSize: '0.8125rem' }}>
                      {/* Timeline dot */}
                      <div style={{ position: 'absolute', left: '-1.45rem', top: '0.2rem', width: '10px', height: '10px', backgroundColor: 'var(--primary)', borderRadius: '50%' }} />
                      
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ fontWeight: 800, color: 'var(--text-primary)' }}>
                            {update.update_title_en} / {update.update_title_bn}
                          </div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                            Posted: {updateDate}
                          </span>
                        </div>
                        <span className="badge" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)', fontSize: '0.65rem', fontWeight: 800 }}>
                          {update.progress}% Complete
                        </span>
                      </div>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', margin: '0.25rem 0 0 0', lineHeight: 1.4 }}>
                        {update.update_description_en}
                      </p>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', margin: '0.1rem 0 0 0', fontStyle: 'italic', lineHeight: 1.4 }}>
                        {update.update_description_bn}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      </Drawer>

    </div>
  );
}
