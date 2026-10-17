import { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { successHaptic } from '@/haptics';
import { queryClient } from '@/api/query-client';
import { supabase } from '@/auth/supabase';
import { useAuth } from '@/auth/auth-provider';
import { env } from '@/config/env';
import { LiveOptionQuote, usePriceStore } from './price-store';

interface PriceMessage {
  symbol: string;
  price: string;
  at: string;
}

interface OptionMessage extends LiveOptionQuote {
  symbol: string;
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
  invalidate(['notifications', 'orders', 'portfolio', 'positions', 'entitlements']);
}

const SocketContext = createContext<SocketContextValue | undefined>(undefined);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const socketRef = useRef<Socket | null>(null);
  const eventsRef = useRef<Socket | null>(null);
  const counts = useRef(new Map<string, number>());
  const setPrice = usePriceStore((s) => s.setPrice);
  const setOption = usePriceStore((s) => s.setOption);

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
      socket.on('option', ({ symbol, ...quote }: OptionMessage) => setOption(symbol, quote));
      socket.on('connect', () => {
        const symbols = [...counts.current.keys()];
        if (symbols.length > 0) socket.emit('subscribe', { symbols });
      });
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
  }, [session, setPrice, setOption]);

  const value = useMemo<SocketContextValue>(
    () => ({
      subscribe: (symbols) => {
        const fresh = symbols.filter((symbol) => {
          const next = (counts.current.get(symbol) ?? 0) + 1;
          counts.current.set(symbol, next);
          return next === 1;
        });
        if (fresh.length > 0 && socketRef.current?.connected) socketRef.current.emit('subscribe', { symbols: fresh });
      },
      unsubscribe: (symbols) => {
        const gone = symbols.filter((symbol) => {
          const next = (counts.current.get(symbol) ?? 0) - 1;
          if (next > 0) {
            counts.current.set(symbol, next);
            return false;
          }
          counts.current.delete(symbol);
          return true;
        });
        if (gone.length > 0 && socketRef.current?.connected) socketRef.current.emit('unsubscribe', { symbols: gone });
      },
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
