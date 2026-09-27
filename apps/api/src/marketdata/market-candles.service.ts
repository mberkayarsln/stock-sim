import { Inject, Injectable } from '@nestjs/common';
import { Candle } from './domain/candle';
import { resolveTimeframe, Timeframe } from './domain/timeframe';
import { MARKET_DATA_PROVIDER, MarketDataProvider } from './provider/market-data-provider.interface';

@Injectable()
export class MarketCandlesService {
  constructor(@Inject(MARKET_DATA_PROVIDER) private readonly provider: MarketDataProvider) {}

  getCandles(symbol: string, timeframe: Timeframe): Promise<Candle[]> {
    const { alpaca, start, limit } = resolveTimeframe(timeframe);
    return this.provider.getBars(symbol, alpaca, start, limit);
  }
}
