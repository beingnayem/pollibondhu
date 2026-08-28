import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { PageLayout } from '../layout/PageLayout';
import { 
  DataTable, 
  Search, 
  Filters, 
  Pagination, 
  Drawer, 
  StatusBadge, 
  ConfirmationDialog 
} from './index';
import { ShieldAlert, UserCheck, UserX, RefreshCw } from 'lucide-react';

interface ProfileResponse {
  full_name_en: string;
  full_name_bn: string;
  nid: string | null;
  brn: string | null;
  date_of_birth: string;
  ward_number: number;
  village: string;
  profile_picture_url: string | null;
}

interface UserListItem {
  id: string;
  phone: string;
  role: string;
  is_blocked: boolean;
  created_at: string;
  profile: ProfileResponse | null;
}

interface UserListResponse {
  items: UserListItem[];
  total: number;
}

export function UserManagement() {
  const queryClient = useQueryClient();
  const [currentPage, setCurrentPage] = useState(1);
  const [searchVal, setSearchVal] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const itemsPerPage = 10;

  // Selected user for details drawer
  const [selectedUser, setSelectedUser] = useState<UserListItem | null>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileDraft, setProfileDraft] = useState({ phone: '', full_name_en: '', full_name_bn: '', ward_number: '', village: '' });

  // Status block dialog state
  const [isBlockConfirmOpen, setIsBlockConfirmOpen] = useState(false);
  const [blockStatusTarget, setBlockStatusTarget] = useState<boolean | null>(null);

  // Fetch Users Query
  const skip = (currentPage - 1) * itemsPerPage;
  const { data, isLoading, isError, error, refetch } = useQuery<UserListResponse>({
    queryKey: ['admin', 'users', skip, roleFilter, statusFilter, searchVal],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append('skip', String(skip));
      params.append('limit', String(itemsPerPage));
      if (roleFilter !== 'All') params.append('role', roleFilter);
      if (statusFilter !== 'All') {
        params.append('is_blocked', statusFilter === 'Blocked' ? 'true' : 'false');
      }
      if (searchVal) params.append('search', searchVal);

      return apiClient.get<UserListResponse>(`/admin/users?${params.toString()}`);
    }
  });

  // Role assignment mutation
  const roleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      return apiClient.put<UserListItem>(`/admin/users/${userId}/role`, { role });
    },
    onSuccess: (updatedUser) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      // Update selected user view state
      if (selectedUser && selectedUser.id === updatedUser.id) {
        setSelectedUser(updatedUser);
      }
    },
    onError: (err: any) => {
      alert(err.message || 'Failed to update user role.');
    }
  });

  // Status Block mutation
  const blockMutation = useMutation({
    mutationFn: async ({ userId, isBlocked }: { userId: string; isBlocked: boolean }) => {
      return apiClient.put<UserListItem>(`/admin/users/${userId}/status`, { is_blocked: isBlocked });
    },
    onSuccess: (updatedUser) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      // Update selected user view state
      if (selectedUser && selectedUser.id === updatedUser.id) {
        setSelectedUser(updatedUser);
      }
    },
    onError: (err: any) => {
      alert(err.message || 'Failed to update account block status.');
    }
  });

  const profileMutation = useMutation({
    mutationFn: ({ userId, data }: { userId: string; data: Record<string, string | number> }) =>
      apiClient.put<UserListItem>(`/admin/users/${userId}`, data),
    onSuccess: (updatedUser) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      setSelectedUser(updatedUser);
      setIsEditingProfile(false);
    },
    onError: (err: any) => alert(err.message || 'Failed to update user details.')
  });

  const selectUser = (user: UserListItem) => {
    setSelectedUser(user);
    setIsEditingProfile(false);
    setProfileDraft({
      phone: user.phone,
      full_name_en: user.profile?.full_name_en || '',
      full_name_bn: user.profile?.full_name_bn || '',
      ward_number: String(user.profile?.ward_number || ''),
      village: user.profile?.village || '',
    });
  };

  const columns = [
    {
      header: 'Name',
      accessor: (row: UserListItem) => row.profile?.full_name_en || 'No Profile Data'
    },
    { header: 'Phone Number', accessor: 'phone' as const },
    {
      header: 'Union Area',
      accessor: (row: UserListItem) => row.profile ? `Ward ${row.profile.ward_number}, ${row.profile.village}` : 'N/A'
    },
    {
      header: 'Role',
      accessor: (row: UserListItem) => (
        <span style={{ fontWeight: 600, color: row.role === 'SuperAdmin' ? 'var(--secondary)' : 'var(--text-secondary)' }}>
          {row.role}
        </span>
      )
    },
    {
      header: 'Account Status',
      accessor: (row: UserListItem) => (
        <StatusBadge 
          status={row.is_blocked ? 'Blocked' : 'Active'} 
          type={row.is_blocked ? 'danger' : 'success'} 
        />
      )
    }
  ];

  const handleRoleChange = (userId: string, newRole: string) => {
    roleMutation.mutate({ userId, role: newRole });
  };

  const triggerBlockStatusChange = (isBlocked: boolean) => {
    setBlockStatusTarget(isBlocked);
    setIsBlockConfirmOpen(true);
  };

  const confirmBlockStatusChange = () => {
    if (selectedUser && blockStatusTarget !== null) {
      blockMutation.mutate({ userId: selectedUser.id, isBlocked: blockStatusTarget });
    }
  };

  const totalPages = data ? Math.ceil(data.total / itemsPerPage) : 0;

  const handleRefresh = async () => {
    setCurrentPage(1);
    setIsRefreshing(true);
    try {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      await refetch();
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <PageLayout title="User & Staff Management">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        
        {/* Filters and Search Action Bar */}
        <div
          className="card"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) auto',
            gap: '1rem',
            padding: '1.25rem',
            border: '1px solid var(--surface-border)',
            alignItems: 'end',
          }}
        >
          <div style={{ display: 'grid', gap: '0.875rem' }}>
            <Search
              value={searchVal}
              onChange={(val) => { setSearchVal(val); setCurrentPage(1); }}
              placeholder="Search phone or names..."
              className="user-mgmt-search"
            />

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.875rem' }}>
              <Filters
                label="Role"
                value={roleFilter}
                onChange={(val) => { setRoleFilter(val); setCurrentPage(1); }}
                options={[
                  { label: 'All Roles', value: 'All' },
                  { label: 'Citizen', value: 'Citizen' },
                  { label: 'UnionAdmin', value: 'UnionAdmin' },
                  { label: 'ServiceOfficer', value: 'ServiceOfficer' },
                  { label: 'AgricultureOfficer', value: 'AgricultureOfficer' },
                  { label: 'Moderator', value: 'Moderator' },
                  { label: 'ContentManager', value: 'ContentManager' }
                ]}
              />

              <Filters
                label="Status"
                value={statusFilter}
                onChange={(val) => { setStatusFilter(val); setCurrentPage(1); }}
                options={[
                  { label: 'All Statuses', value: 'All' },
                  { label: 'Active', value: 'Active' },
                  { label: 'Blocked', value: 'Blocked' }
                ]}
              />
            </div>
          </div>

          <button
            onClick={handleRefresh}
            className="btn btn-secondary"
            disabled={isLoading || isRefreshing}
            style={{
              height: '42px',
              padding: '0 1rem',
              minWidth: '124px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              whiteSpace: 'nowrap',
              alignSelf: 'end',
            }}
            aria-label="Refresh user management records"
          >
            <RefreshCw size={16} style={{ animation: isRefreshing ? 'spin 0.8s linear infinite' : undefined }} />
            {isRefreshing ? 'Refreshing' : 'Refresh'}
          </button>
        </div>

        {/* Users Table */}
        <div className="card" style={{ padding: '1.5rem', border: '1px solid var(--surface-border)', backgroundColor: 'var(--surface)' }}>
          {isError ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--danger)' }}>
              <ShieldAlert size={48} style={{ marginInline: 'auto', marginBottom: '1rem' }} />
              <h4>Failed to load administrative user logs</h4>
              <p style={{ fontSize: '0.875rem' }}>{(error as any)?.message || 'Unauthorized access rights configuration.'}</p>
            </div>
          ) : (
            <>
              <DataTable
                columns={columns}
                data={data?.items || []}
                isLoading={isLoading}
                onRowClick={selectUser}
                emptyMessage="No users matching the filter parameters."
              />

              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                totalItems={data?.total}
                itemsPerPage={itemsPerPage}
              />
            </>
          )}
        </div>

        {/* User Profile Details Drawer */}
        <Drawer
          isOpen={!!selectedUser}
          onClose={() => setSelectedUser(null)}
          title="User Account Details"
          width="480px"
        >
          {selectedUser && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              {/* Profile card summary */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', borderBottom: '1px solid var(--surface-border)', paddingBottom: '1.25rem' }}>
                <div style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--primary-light)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: '1.5rem',
                  boxShadow: 'var(--shadow-sm)'
                }}>
                  {selectedUser.profile?.full_name_en?.charAt(0) || 'U'}
                </div>
                <div>
                  <h4 style={{ margin: '0 0 0.25rem', fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {selectedUser.profile?.full_name_en || 'No Name Provided'}
                  </h4>
                  <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>{selectedUser.phone}</span>
                </div>
              </div>

              {/* Personal details fields */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.875rem' }}>
                <div>
                  <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: 600 }}>Bengali Name</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{selectedUser.profile?.full_name_bn || 'N/A'}</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: 600 }}>NID / BRN</span>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{selectedUser.profile?.nid || selectedUser.profile?.brn || 'N/A'}</span>
                  </div>
                  <div>
                    <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: 600 }}>Date of Birth</span>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{selectedUser.profile?.date_of_birth || 'N/A'}</span>
                  </div>
                </div>

                <div>
                  <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: 600 }}>Union Area Location</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                    Ward {selectedUser.profile?.ward_number || 'N/A'}, village {selectedUser.profile?.village || 'N/A'}
                  </span>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--surface-border)', paddingTop: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.875rem' }}>
                  <h5 style={{ margin: 0, fontSize: '0.875rem' }}>Profile details</h5>
                  <button className="btn btn-secondary" onClick={() => setIsEditingProfile(!isEditingProfile)} style={{ padding: '0.375rem 0.75rem' }}>
                    {isEditingProfile ? 'Cancel' : 'Edit details'}
                  </button>
                </div>
                {isEditingProfile && (
                  <form onSubmit={(event) => {
                    event.preventDefault();
                    profileMutation.mutate({ userId: selectedUser.id, data: { ...profileDraft, ward_number: Number(profileDraft.ward_number) } });
                  }} style={{ display: 'grid', gap: '0.75rem' }}>
                    {[
                      ['phone', 'Phone number', 'tel'],
                      ['full_name_en', 'English name', 'text'],
                      ['full_name_bn', 'Bangla name', 'text'],
                      ['ward_number', 'Ward number', 'number'],
                      ['village', 'Village', 'text'],
                    ].map(([field, label, type]) => (
                      <label key={field} style={{ display: 'grid', gap: '0.25rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        {label}
                        <input required type={type} value={profileDraft[field as keyof typeof profileDraft]} onChange={(event) => setProfileDraft({ ...profileDraft, [field]: event.target.value })} style={{ padding: '0.55rem', border: '1px solid var(--surface-border)', borderRadius: 'var(--radius-sm)' }} />
                      </label>
                    ))}
                    <button className="btn btn-primary" disabled={profileMutation.isPending} type="submit">{profileMutation.isPending ? 'Saving…' : 'Save user details'}</button>
                  </form>
                )}
              </div>

              {/* Administrative controls section */}
              <div style={{ borderTop: '1px solid var(--surface-border)', paddingTop: '1.5rem', marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <h5 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Administrative Console
                </h5>

                {/* Role Assignment dropdown select */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                  <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Assign Role Access Level</label>
                  <select
                    value={selectedUser.role}
                    onChange={(e) => handleRoleChange(selectedUser.id, e.target.value)}
                    disabled={selectedUser.role === 'SuperAdmin'}
                    style={{
                      padding: '0.625rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--surface-border)',
                      outline: 'none',
                      fontSize: '0.875rem',
                      backgroundColor: 'var(--surface)',
                      color: 'var(--text-primary)',
                      cursor: selectedUser.role === 'SuperAdmin' ? 'not-allowed' : 'pointer'
                    }}
                  >
                    <option value="Citizen">Citizen</option>
                    <option value="UnionAdmin">UnionAdmin</option>
                    <option value="ServiceOfficer">ServiceOfficer</option>
                    <option value="AgricultureOfficer">AgricultureOfficer</option>
                    <option value="Moderator">Moderator</option>
                    <option value="ContentManager">ContentManager</option>
                  </select>
                  {selectedUser.role === 'SuperAdmin' && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontStyle: 'italic' }}>
                      SuperAdmin roles cannot be modified from the local console.
                    </span>
                  )}
                </div>

                {/* Block Status Trigger controls */}
                {selectedUser.role !== 'SuperAdmin' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                    <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Account Controls</label>
                    {selectedUser.is_blocked ? (
                      <button
                        onClick={() => triggerBlockStatusChange(false)}
                        className="btn btn-primary"
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', paddingBlock: '0.625rem' }}
                      >
                        <UserCheck size={16} />
                        Unblock User Profile
                      </button>
                    ) : (
                      <button
                        onClick={() => triggerBlockStatusChange(true)}
                        className="btn btn-danger"
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', paddingBlock: '0.625rem' }}
                      >
                        <UserX size={16} />
                        Block User Profile
                      </button>
                    )}
                  </div>
                )}
              </div>

            </div>
          )}
        </Drawer>

        {/* Confirmation dialog for blocking/unblocking users */}
        <ConfirmationDialog
          isOpen={isBlockConfirmOpen}
          onClose={() => setIsBlockConfirmOpen(false)}
          onConfirm={confirmBlockStatusChange}
          title={blockStatusTarget ? 'Block User Account?' : 'Unblock User Account?'}
          message={
            blockStatusTarget
              ? 'Are you sure you want to block this user account? The citizen or staff member will immediately lose access to all PolliBondhu portals.'
              : 'Are you sure you want to unblock this user account? The citizen or staff member will recover full service and login permissions.'
          }
          isDanger={!!blockStatusTarget}
          confirmLabel={blockStatusTarget ? 'Block Account' : 'Unblock Account'}
        />

      </div>
    </PageLayout>
  );
}
