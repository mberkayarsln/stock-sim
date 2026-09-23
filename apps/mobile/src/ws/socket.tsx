import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import { io, Socket } from 'socket.io-client';
import { env } from '@/config/env';
import { useAuth } from '@/auth/auth-provider';
import { priceKey, usePriceStore } from './price-store';

export interface SymbolRef {
  exchange: string;
  symbol: string;
}

interface PriceMessage {
  exchange: string;
  symbol: string;
  price: string;
  at: string;
}

interface SubscribeError {
  symbol?: string;
  reason: string;
}

interface SocketContextValue {
  subscribe: (symbols: SymbolRef[]) => void;
  unsubscribe: (symbols: SymbolRef[]) => void;
}

const SocketContext = createContext<SocketContextValue | undefined>(undefined);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const token = session?.access_token ?? null;
  const socketRef = useRef<Socket | null>(null);
  const setPrice = usePriceStore((s) => s.setPrice);
  const clear = usePriceStore((s) => s.clear);

  useEffect(() => {
    if (!token) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      clear();
      return;
    }

    const socket = io(`${env.wsUrl}/prices`, {
      transports: ['websocket'],
      auth: { token },
    });
    socketRef.current = socket;

    socket.on('price', (msg: PriceMessage) => {
      setPrice(priceKey(msg.exchange, msg.symbol), {
        price: msg.price,
        at: msg.at,
      });
    });
    socket.on('subscribe_error', (err: SubscribeError) => {
      console.warn(`WS subscribe_error: ${err.symbol ?? '-'} ${err.reason}`);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, setPrice, clear]);

  const value = useMemo<SocketContextValue>(
    () => ({
      subscribe: (symbols) =>
        socketRef.current?.emit('subscribe', { symbols }),
      unsubscribe: (symbols) =>
        socketRef.current?.emit('unsubscribe', { symbols }),
    }),
    [],
  );

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
}

export function useSocket(): SocketContextValue {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return ctx;
}
