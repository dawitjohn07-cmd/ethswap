'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Role } from '@ethswap/domain-types';
import { apiRequest } from '../api/client';

export interface AuthMember {
  id: string;
  email: string;
  displayName: string;
  avatarKey: string | null;
  city: string | null;
  area: string | null;
  bio: string | null;
  preferredContact: string | null;
  role: Role;
  status: string;
  emailVerifiedAt: string | null;
  notificationPreferences: Record<string, boolean>;
  createdAt: string;
}

interface AuthContextValue {
  member: AuthMember | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  member: null,
  loading: true,
  refreshUser: async () => undefined,
  logout: async () => undefined,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [member, setMember] = useState<AuthMember | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiRequest<AuthMember>('/members/me', {
        skipAuthRefresh: false,
      });
      setMember(res.data);
    } catch {
      setMember(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST', skipAuthRefresh: true });
    } finally {
      setMember(null);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  return (
    <AuthContext.Provider value={{ member, loading, refreshUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
