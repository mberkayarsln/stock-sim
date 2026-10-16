import { Candle } from '../domain/candle';
import { Quote } from '../domain/quote';

export interface MarketDataProvider {
  subscribe(symbols: string[]): void;
  unsubscribe(symbols: string[]): void;
  overflow(): string[];
  getSnapshot(symbol: string): Promise<Quote | null>;
  getSnapshots(symbols: string[]): Promise<Quote[]>;
  getBars(symbol: string, timeframe: string, start: string, limit: number): Promise<Candle[]>;
}

export const MARKET_DATA_PROVIDER = Symbol('MARKET_DATA_PROVIDER');
