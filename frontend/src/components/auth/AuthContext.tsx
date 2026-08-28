import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiClient } from '../../api/client';

export interface UserProfile {
  id: string;
  phone: string;
  role: string;
  is_blocked: boolean;
  profile?: {
    full_name_en: string;
    full_name_bn: string;
    nid?: string;
    brn?: string;
    date_of_birth?: string;
    ward_number?: number;
    village?: string;
    profile_picture_url?: string;
  };
}

/** The first workspace each role should see after authentication. */
export function getDashboardPath(role?: string): string {
  switch (role) {
    case 'SuperAdmin':
    case 'UnionAdmin':
      return '/admin/dashboard';
    case 'ServiceOfficer':
      return '/admin/applications';
    case 'AgricultureOfficer':
      return '/admin/agriculture';
    case 'Moderator':
      return '/admin/complaints';
    case 'ContentManager':
      return '/admin/announcements';
    default:
      return '/my-portal';
  }
}

export const ROLE_PERMISSIONS: Record<string, string[]> = {
  SuperAdmin: [
    "system:register_union",
    "system:create_union_admin",
    "system:view_settings",
    "user:manage_staff",
    "user:block_citizen",
    "service:create_schema",
    "service:review",
    "service:recommend_status",
    "service:approve_certificate",
    "payment:verify",
    "shomaj:post",
    "shomaj:moderate",
    "complaint:classify",
    "agri:manage_slots",
    "agri:publish_advisory",
    "agri:book_appointment",
    "content:manage_directories",
    "content:manage_announcements",
    "content:manage_surveys",
    "project:update",
    "audit:read_global",
    "audit:read_union",
  ],
  UnionAdmin: [
    "user:manage_staff",
    "user:block_citizen",
    "service:create_schema",
    "service:review",
    "service:recommend_status",
    "service:approve_certificate",
    "payment:verify",
    "shomaj:post",
    "shomaj:moderate",
    "complaint:classify",
    "agri:manage_slots",
    "agri:publish_advisory",
    "content:manage_directories",
    "content:manage_announcements",
    "content:manage_surveys",
    "project:update",
    "audit:read_union",
  ],
  Citizen: [
    "service:apply",
    "payment:submit_txid",
    "shomaj:post",
    "complaint:file",
    "agri:book_appointment",
    "content:vote_polls",
  ],
  ServiceOfficer: [
    "service:review",
    "service:recommend_status",
  ],
  AgricultureOfficer: [
    "agri:manage_slots",
    "agri:publish_advisory",
  ],
  Moderator: [
    "shomaj:moderate",
    "complaint:classify",
  ],
  ContentManager: [
    "content:manage_directories",
    "content:manage_announcements",
    "content:manage_surveys",
    "project:update",
  ],
};

interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, refreshToken: string) => Promise<UserProfile | null>;
  logout: () => void;
  hasPermission: (permission: string) => boolean;
  hasRole: (role: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchProfile = async (): Promise<UserProfile | null> => {
    try {
      const data = await apiClient.get<UserProfile>('/profile');
      setUser(data);
      return data;
    } catch (err) {
      // Clear invalid credentials
      localStorage.removeItem('auth_token');
      localStorage.removeItem('refresh_token');
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      fetchProfile();
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = async (token: string, refreshToken: string) => {
    setIsLoading(true);
    localStorage.setItem('auth_token', token);
    localStorage.setItem('refresh_token', refreshToken);
    return fetchProfile();
  };

  const logout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('refresh_token');
    setUser(null);
  };

  const hasPermission = (permission: string): boolean => {
    if (!user) return false;
    const permissions = ROLE_PERMISSIONS[user.role] || [];
    return permissions.includes(permission);
  };

  const hasRole = (role: string): boolean => {
    return user?.role === role;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        hasPermission,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
