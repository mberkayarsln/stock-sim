import { create } from 'zustand';

export interface LivePrice {
  price: string;
  at: string;
}

interface PriceState {
  prices: Record<string, LivePrice>;
  setPrice: (key: string, price: LivePrice) => void;
  clear: () => void;
}

export const usePriceStore = create<PriceState>((set) => ({
  prices: {},
  setPrice: (key, price) =>
    set((state) => ({ prices: { ...state.prices, [key]: price } })),
  clear: () => set({ prices: {} }),
}));

export function priceKey(exchange: string, symbol: string): string {
  return `${exchange.toUpperCase()}:${symbol.toUpperCase()}`;
}

export function useLivePrice(exchange: string, symbol: string) {
  return usePriceStore((state) => state.prices[priceKey(exchange, symbol)]);
}
