import { Inject, Injectable } from '@nestjs/common';
import { Candle } from './domain/candle';
import { resolveTimeframe, Timeframe } from './domain/timeframe';
import { MARKET_DATA_PROVIDER, MarketDataProvider } from './provider/market-data-provider.interface';

interface CacheEntry {
  data: Candle[];
  expires: number;
}

@Injectable()
export class MarketCandlesService {
  private readonly cache = new Map<string, CacheEntry>();

  constructor(@Inject(MARKET_DATA_PROVIDER) private readonly provider: MarketDataProvider) {}

  async getCandles(symbol: string, timeframe: Timeframe): Promise<Candle[]> {
    const key = `${symbol.toUpperCase()}:${timeframe}`;
    const hit = this.cache.get(key);
    if (hit && hit.expires > Date.now()) {
      return hit.data;
    }
    const { alpaca, start, limit } = resolveTimeframe(timeframe);
    const data = await this.provider.getBars(symbol, alpaca, start, limit);
    const ttl = timeframe === '1G' || timeframe === '1H' ? 20000 : 300000;
    this.cache.set(key, { data, expires: Date.now() + ttl });
    return data;
  }
}
