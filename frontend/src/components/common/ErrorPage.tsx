import { Link, useNavigate, useParams } from 'react-router-dom';
import type { ReactNode } from 'react';
import { AlertTriangle, ArrowLeft, Clock3, Home, RefreshCw, ServerCrash, ShieldAlert, WifiOff } from 'lucide-react';

const ERROR_DETAILS: Record<number, { title: string; description: string; icon: ReactNode }> = {
  400: { title: 'Bad request', description: 'The request could not be understood. Please review the information and try again.', icon: <AlertTriangle size={34} /> },
  403: { title: 'Access restricted', description: 'You do not have permission to open this page. Sign in with an authorized account or return to the portal.', icon: <ShieldAlert size={34} /> },
  404: { title: 'Page not found', description: 'The page may have moved, expired, or no longer be available.', icon: <Home size={34} /> },
  408: { title: 'Request timed out', description: 'The service took too long to respond. Check your connection and try again.', icon: <Clock3 size={34} /> },
  429: { title: 'Too many requests', description: 'Please wait a moment before trying again. This helps protect Furfuri Nagar services for everyone.', icon: <Clock3 size={34} /> },
  500: { title: 'Something went wrong', description: 'An unexpected server error occurred. Our team can investigate if the problem continues.', icon: <ServerCrash size={34} /> },
  502: { title: 'Service connection issue', description: 'The portal could not reach a required service. Please try again shortly.', icon: <WifiOff size={34} /> },
  503: { title: 'Service temporarily unavailable', description: 'Furfuri Nagar services are temporarily unavailable. Please return shortly.', icon: <ServerCrash size={34} /> },
  504: { title: 'Gateway timed out', description: 'A connected service took too long to respond. Please try again shortly.', icon: <Clock3 size={34} /> },
};

export function ErrorPage({ status: forcedStatus }: { status?: number }) {
  const { status: statusParameter } = useParams<{ status: string }>();
  const navigate = useNavigate();
  const status = forcedStatus || Number(statusParameter) || 404;
  const detail = ERROR_DETAILS[status] || ERROR_DETAILS[404];

  return (
    <main className="error-page-shell">
      <section className="error-page-card">
        <img className="error-page-logo" src="/furfuri_nagar.png" alt="Furfuri Nagar Union Parishad" />
        <div className="error-page-code">{status}</div>
        <div className="error-page-icon">{detail.icon}</div>
        <h1>{detail.title}</h1>
        <p>{detail.description}</p>
        <p className="union-slogan union-slogan--center">“Dimag ki batti jalegi, Furfuri Nagar ab digitally chalegi!”</p>
        <div className="error-page-actions">
          <button className="btn btn-primary" onClick={() => window.location.reload()}><RefreshCw size={17} /> Try again</button>
          <Link className="btn btn-secondary" to="/"><Home size={17} /> Go home</Link>
          <button className="btn btn-ghost" onClick={() => navigate(-1)}><ArrowLeft size={17} /> Go back</button>
        </div>
      </section>
    </main>
  );
}
