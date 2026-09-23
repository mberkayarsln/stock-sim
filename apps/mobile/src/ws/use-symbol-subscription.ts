import { useEffect } from 'react';
import { useSocket, SymbolRef } from './socket';

export function useSymbolSubscription(symbols: SymbolRef[]): void {
  const { subscribe, unsubscribe } = useSocket();
  const key = symbols
    .map((s) => `${s.exchange}:${s.symbol}`)
    .sort()
    .join(',');

  useEffect(() => {
    if (symbols.length === 0) {
      return;
    }
    subscribe(symbols);
    return () => unsubscribe(symbols);
  }, [key]);
}
