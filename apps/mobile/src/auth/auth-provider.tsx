import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { queryClient } from '@/api/query-client';
import { useTaskGuide } from '@/guide/task-guide';
import { unregisterPush } from '@/notifications/push';
import { supabase } from './supabase';
import { identifyPurchaser } from '@/pro/purchases';

function clearUserData(): void {
  queryClient.clear();
  useTaskGuide.getState().clear();
  useTaskGuide.getState().dismissCompleted();
}

interface AuthContextValue {
  session: Session | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const userIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const apply = (next: Session | null) => {
      const userId = next?.user.id ?? null;
      if (userIdRef.current !== undefined && userIdRef.current !== userId) {
        clearUserData();
      }
      userIdRef.current = userId;
      setSession(next);
    };

    supabase.auth.getSession().then(({ data }) => {
      apply(data.session);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      apply(next);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      loading,
      signOut: async () => {
        await unregisterPush();
        await identifyPurchaser(null).catch(() => undefined);
        await supabase.auth.signOut();
      },
    }),
    [session, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
