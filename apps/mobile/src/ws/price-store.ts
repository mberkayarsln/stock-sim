import { create } from 'zustand';

export interface LivePrice {
  price: string;
  at: string;
}

interface PriceState {
  prices: Record<string, LivePrice>;
  setPrice: (symbol: string, price: string, at: string) => void;
}

export const usePriceStore = create<PriceState>((set) => ({
  prices: {},
  setPrice: (symbol, price, at) =>
    set((state) => ({ prices: { ...state.prices, [symbol.toUpperCase()]: { price, at } } })),
}));

export function useLivePrice(symbol: string | undefined): LivePrice | undefined {
  return usePriceStore((state) => (symbol ? state.prices[symbol.toUpperCase()] : undefined));
}
