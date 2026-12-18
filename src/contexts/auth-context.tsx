'use client';

import { createContext, useContext, useEffect, useCallback, type ReactNode } from 'react';
import { useAuthStore } from '@/stores/auth-store';
import type { SessionUser, UserRole } from '@/types';
import { roleHome } from '@/lib/rbac/permissions';

// Not imported from @/lib/supabase/client: a static import would put the whole Supabase
// library back into every page's bundle (it is loaded lazily below).
const hasSupabaseConfig = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

interface AuthContextValue {
  user: SessionUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<SessionUser>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  accessToken: string | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchMe(): Promise<{ user: SessionUser | null; accessToken: string | null }> {
  const res = await fetch('/api/auth/me');
  if (!res.ok) return { user: null, accessToken: null };
  const json = await res.json();
  return {
    user: json.user ?? null,
    accessToken: null,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { user, isLoading, setUser, setLoading, logout: clearUser } = useAuthStore();

  const refresh = useCallback(async () => {
    // Re-checking an existing session (e.g. Supabase re-emits SIGNED_IN when the tab
    // regains focus) happens silently instead of flashing every page back to "loading".
    if (!useAuthStore.getState().user) setLoading(true);
    try {
      const { user: me } = await fetchMe();
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [setUser, setLoading]);

  useEffect(() => {
    refresh();
    if (!hasSupabaseConfig()) return;
    // Performance: the Supabase client (~77 KB gzipped) is only needed to hear about
    // sign-in / sign-out in other tabs, so it is downloaded after the page is interactive
    // instead of being part of every page's initial JavaScript.
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    import('@/lib/supabase/client')
      .then(({ createClient }) => {
        if (cancelled) return;
        const {
          data: { subscription },
        } = createClient().auth.onAuthStateChange((event) => {
          if (event === 'SIGNED_OUT') {
            clearUser();
            return;
          }
          // INITIAL_SESSION fires straight after subscribing (we already called refresh above)
          // and TOKEN_REFRESHED does not change the profile, so re-fetching on them only
          // doubled the /api/auth/me traffic on every page load.
          if (event === 'SIGNED_IN' || event === 'USER_UPDATED') refresh();
        });
        unsubscribe = () => subscription.unsubscribe();
      })
      .catch(() => {
        /* env misconfigured or offline: session changes are picked up on the next page load */
      });
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [refresh, clearUser]);

  const login = async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error ?? 'Login failed');
    const sessionUser = json.user as SessionUser;
    setUser(sessionUser);
    return sessionUser;
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      /* continue clearing local state */
    }
    try {
      if (hasSupabaseConfig()) {
        const { createClient } = await import('@/lib/supabase/client');
        await createClient().auth.signOut();
      }
    } catch {
      /* ignore */
    }
    clearUser();
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, refresh, accessToken: null }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function getPostLoginPath(role: UserRole) {
  return roleHome[role];
}
