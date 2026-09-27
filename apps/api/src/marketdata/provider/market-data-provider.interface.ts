import { Quote } from '../domain/quote';

export interface MarketDataProvider {
  subscribe(symbols: string[]): void;
  unsubscribe(symbols: string[]): void;
  getSnapshot(symbol: string): Promise<Quote | null>;
}

export const MARKET_DATA_PROVIDER = Symbol('MARKET_DATA_PROVIDER');
