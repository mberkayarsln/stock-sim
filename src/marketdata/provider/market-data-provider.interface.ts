import { Decimal } from 'decimal.js';
import { SymbolId } from '../../instrument/domain/symbol-id';

export interface Quote {
  symbolId: SymbolId;
  price: Decimal;
  at: Date;
}

export interface Candle {
  symbolId: SymbolId;
  open: Decimal;
  high: Decimal;
  low: Decimal;
  close: Decimal;
  volume: Decimal;
  at: Date;
}

export type QuoteListener = (quote: Quote) => void;

export type Unsubscribe = () => void;

export interface MarketDataProvider {
  getQuote(symbolId: SymbolId): Promise<Quote>;
  getQuotes(symbolIds: SymbolId[]): Promise<Map<string, Quote>>;
  getCandles(
    symbolId: SymbolId,
    from: Date,
    to: Date,
    timeframe?: string,
  ): Promise<Candle[]>;
  subscribe(symbolId: SymbolId, listener: QuoteListener): Unsubscribe;
}

export const MARKET_DATA_PROVIDER = Symbol('MARKET_DATA_PROVIDER');
