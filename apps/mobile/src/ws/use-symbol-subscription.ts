import { useEffect } from 'react';
import { useSocket } from './socket';

export function useSymbolSubscription(symbols: string[]): void {
  const { subscribe, unsubscribe } = useSocket();
  const key = symbols.map((s) => s.toUpperCase()).sort().join(',');

  useEffect(() => {
    if (!key) {
      return;
    }
    const list = key.split(',');
    subscribe(list);
    return () => unsubscribe(list);
  }, [key, subscribe, unsubscribe]);
}
