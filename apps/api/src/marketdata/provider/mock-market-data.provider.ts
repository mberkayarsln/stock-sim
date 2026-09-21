import { Injectable } from '@nestjs/common';
import { Decimal } from 'decimal.js';
import { SymbolId } from '../../instrument/domain/symbol-id';
import {
  Candle,
  MarketDataProvider,
  Quote,
  QuoteListener,
  Unsubscribe,
} from './market-data-provider.interface';

@Injectable()
export class MockMarketDataProvider implements MarketDataProvider {
  private readonly basePrices = new Map<string, Decimal>();

  async getQuote(symbolId: SymbolId): Promise<Quote> {
    return {
      symbolId,
      price: this.priceFor(symbolId),
      at: new Date(),
    };
  }

  async getQuotes(symbolIds: SymbolId[]): Promise<Map<string, Quote>> {
    const result = new Map<string, Quote>();
    for (const symbolId of symbolIds) {
      result.set(symbolId.key, await this.getQuote(symbolId));
    }
    return result;
  }

  async getCandles(
    symbolId: SymbolId,
    from: Date,
    to: Date,
    _timeframe?: string,
  ): Promise<Candle[]> {
    const price = this.priceFor(symbolId);
    if (to.getTime() <= from.getTime()) {
      return [];
    }
    return [
      {
        symbolId,
        open: price,
        high: price,
        low: price,
        close: price,
        volume: new Decimal(0),
        at: from,
      },
    ];
  }

  subscribe(_symbolId: SymbolId, _listener: QuoteListener): Unsubscribe {
    return () => undefined;
  }

  private priceFor(symbolId: SymbolId): Decimal {
    const existing = this.basePrices.get(symbolId.key);
    if (existing) {
      return existing;
    }
    const seed = this.hash(symbolId.key);
    const price = new Decimal(10).plus(new Decimal(seed % 49000).div(100));
    this.basePrices.set(symbolId.key, price);
    return price;
  }

  private hash(value: string): number {
    let h = 0;
    for (let i = 0; i < value.length; i++) {
      h = (h * 31 + value.charCodeAt(i)) >>> 0;
    }
    return h;
  }
}
