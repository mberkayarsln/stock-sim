import { Inject, Injectable } from '@nestjs/common';
import { Quote } from './domain/quote';
import { PriceCache } from './price-cache';
import { MARKET_DATA_PROVIDER, MarketDataProvider } from './provider/market-data-provider.interface';

@Injectable()
export class MarketQuoteService {
  constructor(
    private readonly cache: PriceCache,
    @Inject(MARKET_DATA_PROVIDER) private readonly provider: MarketDataProvider,
  ) {}

  async getQuote(symbol: string): Promise<Quote | null> {
    const cached = this.cache.get(symbol);
    if (cached) {
      return cached;
    }
    const snapshot = await this.provider.getSnapshot(symbol);
    if (snapshot) {
      this.cache.set(snapshot);
    }
    return snapshot;
  }

  async getQuotes(symbols: string[]): Promise<Quote[]> {
    const wanted = [...new Set(symbols.map((s) => s.toUpperCase()))];
    const result: Quote[] = [];
    const missing: string[] = [];
    for (const symbol of wanted) {
      const cached = this.cache.get(symbol);
      if (cached) {
        result.push(cached);
      } else {
        missing.push(symbol);
      }
    }
    if (missing.length > 0) {
      const fetched = await this.provider.getSnapshots(missing);
      for (const quote of fetched) {
        this.cache.set(quote);
        result.push(quote);
      }
    }
    return result;
  }
}
