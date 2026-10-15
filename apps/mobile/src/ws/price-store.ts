import { create } from 'zustand';

export interface LivePrice {
  price: string;
  at: string;
}

export interface LiveOptionQuote {
  bid: string;
  ask: string;
  mark: string | null;
  bidSize: number | null;
  askSize: number | null;
  at: string;
}

interface PriceState {
  prices: Record<string, LivePrice>;
  options: Record<string, LiveOptionQuote>;
  setPrice: (symbol: string, price: string, at: string) => void;
  setOption: (symbol: string, quote: LiveOptionQuote) => void;
}

export const usePriceStore = create<PriceState>((set) => ({
  prices: {},
  options: {},
  setPrice: (symbol, price, at) =>
    set((state) => ({ prices: { ...state.prices, [symbol.toUpperCase()]: { price, at } } })),
  setOption: (symbol, quote) =>
    set((state) => ({ options: { ...state.options, [symbol.toUpperCase()]: quote } })),
}));

export function useLivePrice(symbol: string | undefined): LivePrice | undefined {
  return usePriceStore((state) => (symbol ? state.prices[symbol.toUpperCase()] : undefined));
}

export function useLiveOptionQuote(symbol: string | undefined): LiveOptionQuote | undefined {
  return usePriceStore((state) => (symbol ? state.options[symbol.toUpperCase()] : undefined));
}
