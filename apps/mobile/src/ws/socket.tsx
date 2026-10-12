import { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { successHaptic } from '@/haptics';
import { queryClient } from '@/api/query-client';
import { supabase } from '@/auth/supabase';
import { useAuth } from '@/auth/auth-provider';
import { env } from '@/config/env';
import { usePriceStore } from './price-store';

interface PriceMessage {
  symbol: string;
  price: string;
  at: string;
}

interface SocketContextValue {
  subscribe: (symbols: string[]) => void;
  unsubscribe: (symbols: string[]) => void;
}

function invalidate(keys: string[]): void {
  for (const key of keys) {
    queryClient.invalidateQueries({ queryKey: [key] });
  }
}

function onOrderFilled(): void {
  successHaptic();
  invalidate(['orders', 'portfolio', 'positions', 'insight', 'leaderboard']);
}

function onLeaderboardUpdated(): void {
  invalidate(['leaderboard']);
}

function onAccountChanged(): void {
  invalidate(['notifications', 'orders', 'portfolio', 'positions']);
}

const SocketContext = createContext<SocketContextValue | undefined>(undefined);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const socketRef = useRef<Socket | null>(null);
  const eventsRef = useRef<Socket | null>(null);
  const setPrice = usePriceStore((s) => s.setPrice);

  useEffect(() => {
    if (!session || !env.wsUrl) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      eventsRef.current?.disconnect();
      eventsRef.current = null;
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      const token = data.session?.access_token;
      if (!active || !token) {
        return;
      }
      const socket = io(`${env.wsUrl}/prices`, {
        transports: ['websocket'],
        auth: { token },
      });
      socket.on('price', (msg: PriceMessage) => setPrice(msg.symbol, msg.price, msg.at));
      socketRef.current = socket;

      const events = io(`${env.wsUrl}/events`, {
        transports: ['websocket'],
        auth: { token },
      });
      events.on('order.filled', onOrderFilled);
      events.on('notification.created', onAccountChanged);
      events.on('leaderboard.updated', onLeaderboardUpdated);
      events.io.on('reconnect', onAccountChanged);
      eventsRef.current = events;
    });

    return () => {
      active = false;
      socketRef.current?.disconnect();
      socketRef.current = null;
      eventsRef.current?.disconnect();
      eventsRef.current = null;
    };
  }, [session, setPrice]);

  const value = useMemo<SocketContextValue>(
    () => ({
      subscribe: (symbols) => socketRef.current?.emit('subscribe', { symbols }),
      unsubscribe: (symbols) => socketRef.current?.emit('unsubscribe', { symbols }),
    }),
    [],
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocket(): SocketContextValue {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return ctx;
}
