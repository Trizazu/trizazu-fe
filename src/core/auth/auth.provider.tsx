'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { API_ENDPOINTS } from '../api/endpoints';
import { httpClient, unwrap } from '../api/http-client';
import { DataScope, ResolvedAccessMap, SessionPayload, SessionUser } from './auth.types';

interface AuthContextValue {
  user: SessionUser | null;
  access: ResolvedAccessMap;
  isLoading: boolean;
  isAuthenticated: boolean;
  isSuperAdmin: boolean;
  isImpersonating: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  switchAccount: (payload: { agencyId?: string; userId?: string }) => Promise<void>;
  switchBack: () => Promise<void>;
  refreshSession: () => Promise<void>;
  can: (module: string, action?: string) => boolean;
  scopeOf: (module: string) => DataScope;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [access, setAccess] = useState<ResolvedAccessMap>({});
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();
  const router = useRouter();

  const applySession = useCallback((session: SessionPayload) => {
    setUser(session.user);
    setAccess(session.access ?? {});
  }, []);

  const clearSession = useCallback(() => {
    setUser(null);
    setAccess({});
    queryClient.clear();
  }, [queryClient]);

  const bootstrapSession = useCallback(async () => {
    setIsLoading(true);
    try {
      const me = await unwrap<SessionPayload>(httpClient.get(API_ENDPOINTS.auth.me));
      applySession(me);
    } catch {
      clearSession();
    } finally {
      setIsLoading(false);
    }
  }, [applySession, clearSession]);

  useEffect(() => {
    bootstrapSession();
  }, [bootstrapSession]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await unwrap<SessionPayload>(
        httpClient.post(API_ENDPOINTS.auth.login, { email, password }),
      );
      queryClient.clear();
      applySession({ user: res.user, access: res.access });
      router.replace('/dashboard');
    },
    [applySession, queryClient, router],
  );

  const logout = useCallback(async () => {
    try {
      await httpClient.post(API_ENDPOINTS.auth.logout);
    } catch {
      // Cookies are cleared by the BFF even if the API is unreachable.
    } finally {
      clearSession();
      router.replace('/login');
    }
  }, [clearSession, router]);

  const switchAccount = useCallback(
    async (payload: { agencyId?: string; userId?: string }) => {
      const res = await unwrap<SessionPayload>(
        httpClient.post(API_ENDPOINTS.auth.switchAccount, payload),
      );
      queryClient.clear();
      applySession({ user: res.user, access: res.access });
      router.replace('/dashboard');
    },
    [applySession, queryClient, router],
  );

  const switchBack = useCallback(async () => {
    const res = await unwrap<SessionPayload>(httpClient.post(API_ENDPOINTS.auth.switchBack));
    queryClient.clear();
    applySession({ user: res.user, access: res.access });
    router.replace('/dashboard');
  }, [applySession, queryClient, router]);

  const refreshSession = useCallback(async () => {
    const me = await unwrap<SessionPayload>(httpClient.get(API_ENDPOINTS.auth.me));
    applySession(me);
  }, [applySession]);

  const isImpersonating = Boolean(user?.impersonatedBy);
  const isSuperAdmin = user?.roleCode === 'SUPER_ADMIN' && !isImpersonating;

  const can = useCallback(
    (module: string, action = 'read'): boolean => {
      if (isSuperAdmin) return true;
      const entry = access[module];
      return Boolean(entry && entry.actions.includes(action));
    },
    [access, isSuperAdmin],
  );

  const scopeOf = useCallback(
    (module: string): DataScope => {
      if (isSuperAdmin) return 'ALL';
      return access[module]?.scope ?? 'OWN';
    },
    [access, isSuperAdmin],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        access,
        isLoading,
        isAuthenticated: Boolean(user),
        isSuperAdmin,
        isImpersonating,
        login,
        logout,
        switchAccount,
        switchBack,
        refreshSession,
        can,
        scopeOf,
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
