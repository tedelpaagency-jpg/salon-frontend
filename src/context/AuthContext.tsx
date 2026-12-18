import { createContext, useContext, useEffect, useState } from 'react';
import {
  api,
  getToken,
  setCurrentBranchId,
  setImpersonatedAgencyId,
  setToken,
} from '@/lib/api';

export interface Branch {
  id: number;
  name: string;
  address?: string;
  open_time: string;
  close_time: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  specialty?: string;
  agency_id: number;
  avatar_url?: string | null;
  agency?: {
    id: number;
    name: string;
    slug: string;
    booking_hold_minutes: number;
    theme_id?: string;
    tax_rate?: number;
    logo_url?: string | null;
    favicon_url?: string | null;
  };
}

interface AuthContextValue {
  user: User | null;
  branches: Branch[];
  currentBranch: Branch | null;
  impersonating: { active: boolean; agency_id: number | null; agency_name: string | null };
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  switchBranch: (branchId: number) => Promise<void>;
  impersonate: (agencyId: number) => Promise<void>;
  stopImpersonating: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [currentBranch, setCurrentBranch] = useState<Branch | null>(null);
  const [impersonating, setImpersonating] = useState<{
    active: boolean;
    agency_id: number | null;
    agency_name: string | null;
  }>({ active: false, agency_id: null, agency_name: null });
  const [loading, setLoading] = useState(true);

  const applyContext = (data: any) => {
    setUser(data.user);
    setBranches(data.branches || []);
    setCurrentBranch(data.currentBranch || null);
    setImpersonating(data.impersonating || { active: false, agency_id: null, agency_name: null });
    if (data.currentBranch?.id) {
      setCurrentBranchId(data.currentBranch.id);
    }
  };

  const refresh = async () => {
    if (!getToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api('/me');
      applyContext(data);
    } catch {
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const login = async (email: string, password: string) => {
    const data = await api('/login', { method: 'POST', body: { email, password } });
    setToken(data.token);
    setImpersonatedAgencyId(null);
    setCurrentBranchId(data.currentBranch?.id ?? null);
    applyContext(data);
  };

  const logout = async () => {
    try {
      await api('/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setToken(null);
    setImpersonatedAgencyId(null);
    setCurrentBranchId(null);
    setUser(null);
  };

  const switchBranch = async (branchId: number) => {
    setCurrentBranchId(branchId);
    await refresh();
  };

  const impersonate = async (agencyId: number) => {
    setImpersonatedAgencyId(agencyId);
    setCurrentBranchId(null);
    await refresh();
  };

  const stopImpersonating = async () => {
    setImpersonatedAgencyId(null);
    setCurrentBranchId(null);
    await refresh();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        branches,
        currentBranch,
        impersonating,
        loading,
        login,
        logout,
        refresh,
        switchBranch,
        impersonate,
        stopImpersonating,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
