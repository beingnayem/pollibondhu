import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Filter, Search, ShieldCheck } from 'lucide-react';
import { apiClient } from '../../api/client';
import { Pagination } from './Pagination';

interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_name: string | null;
  actor_phone: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  occurred_at: string;
  metadata: Record<string, unknown>;
}

export function AuditLogManagement() {
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [entity, setEntity] = useState('');
  const [actorId, setActorId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (action) params.set('action', action);
  if (entity) params.set('entity', entity);
  if (actorId) params.set('actor_id', actorId);
  if (dateFrom) params.set('date_from', new Date(`${dateFrom}T00:00:00`).toISOString());
  if (dateTo) params.set('date_to', new Date(`${dateTo}T23:59:59.999`).toISOString());

  const { data: logs = [], isLoading, error } = useQuery<AuditLog[]>({
    queryKey: ['admin-audit-logs', params.toString()],
    queryFn: () => apiClient.get<AuditLog[]>(`/audit-logs?${params.toString()}`),
  });

  const totalPages = Math.max(1, Math.ceil(logs.length / itemsPerPage));
  const paginatedLogs = logs.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="audit-page page-shell">
      <div className="page-header">
        <div>
          <h1><ShieldCheck size={24} /> Audit Logs</h1>
          <p>Review important administrative actions and their recorded metadata.</p>
        </div>
      </div>

      <div className="card audit-filters">
        <div className="audit-search"><Search size={16} /><input className="input-field" value={search} onChange={(event) => { setSearch(event.target.value); setCurrentPage(1); }} placeholder="Search action, entity, ID, or actor..." /></div>
        <select value={action} onChange={(event) => { setAction(event.target.value); setCurrentPage(1); }} aria-label="Filter by action">
          <option value="">All actions</option>
          <option value="USER_ROLE_UPDATED">User role updated</option>
          <option value="USER_STATUS_UPDATED">User status updated</option>
          <option value="SERVICE_CREATED">Service created</option>
          <option value="SERVICE_UPDATED">Service updated</option>
          <option value="APPLICATION_STATUS_CHANGED">Application status changed</option>
          <option value="PAYMENT_VERIFIED">Payment verified</option>
          <option value="PAYMENT_REJECTED">Payment rejected</option>
          <option value="CERTIFICATE_GENERATED">Certificate generated</option>
          <option value="ANNOUNCEMENT_PUBLISHED">Announcement published</option>
          <option value="COMPLAINT_STATUS_CHANGED">Complaint status changed</option>
          <option value="COMPLAINT_ASSIGNED">Complaint assigned</option>
        </select>
        <select value={entity} onChange={(event) => { setEntity(event.target.value); setCurrentPage(1); }} aria-label="Filter by entity">
          <option value="">All entities</option>
          <option value="User">Users</option>
          <option value="ServiceForm">Services</option>
          <option value="ServiceApplication">Applications</option>
          <option value="Payment">Payments</option>
          <option value="Certificate">Certificates</option>
          <option value="Announcement">Announcements</option>
          <option value="Complaint">Complaints</option>
        </select>
        <input className="input-field" value={actorId} onChange={(event) => { setActorId(event.target.value); setCurrentPage(1); }} placeholder="Actor ID" aria-label="Filter by actor ID" />
        <label className="audit-date"><Calendar size={15} /><input type="date" value={dateFrom} onChange={(event) => { setDateFrom(event.target.value); setCurrentPage(1); }} aria-label="Date from" /></label>
        <label className="audit-date"><Calendar size={15} /><input type="date" value={dateTo} onChange={(event) => { setDateTo(event.target.value); setCurrentPage(1); }} aria-label="Date to" /></label>
        <button type="button" className="btn btn-ghost" onClick={() => { setSearch(''); setAction(''); setEntity(''); setActorId(''); setDateFrom(''); setDateTo(''); setCurrentPage(1); }}><Filter size={15} /> Clear</button>
      </div>

      {isLoading && <div className="card audit-state">Loading audit records...</div>}
      {error && <div className="card audit-state audit-error">Unable to load audit records.</div>}
      {!isLoading && !error && <div className="card audit-table-wrap"><table className="data-table"><thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Entity</th><th>Entity ID</th><th>Metadata</th></tr></thead><tbody>{paginatedLogs.map((log) => <tr key={log.id}><td>{new Date(log.occurred_at).toLocaleString()}</td><td>{log.actor_name || log.actor_phone || 'System'}</td><td><span className="badge badge-info">{log.action}</span></td><td>{log.entity}</td><td><code>{log.entity_id || '-'}</code></td><td><code className="audit-metadata">{JSON.stringify(log.metadata)}</code></td></tr>)}</tbody></table>{logs.length === 0 && <p className="audit-state">No audit records match the selected filters.</p>}<Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} totalItems={logs.length} itemsPerPage={itemsPerPage} /></div>}
    </div>
  );
}
