import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PriceCache } from './price-cache';
import { MARKET_DATA_PROVIDER, MarketDataProvider } from './provider/market-data-provider.interface';

const SNAPSHOT_BATCH = 100;

@Injectable()
export class StockOverflowPoller {
  private readonly logger = new Logger(StockOverflowPoller.name);
  private readonly lastAt = new Map<string, number>();
  private running = false;

  constructor(
    @Inject(MARKET_DATA_PROVIDER) private readonly provider: MarketDataProvider,
    private readonly cache: PriceCache,
  ) {}

  @Cron('*/5 * 9-16 * * 1-5', { timeZone: 'America/New_York' })
  async scheduled(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      await this.poll();
    } catch (error) {
      this.logger.warn(`Overflow poll failed: ${String(error)}`);
    } finally {
      this.running = false;
    }
  }

  async poll(): Promise<void> {
    const symbols = this.provider.overflow();
    for (const symbol of this.lastAt.keys()) {
      if (!symbols.includes(symbol)) this.lastAt.delete(symbol);
    }
    for (let i = 0; i < symbols.length; i += SNAPSHOT_BATCH) {
      const quotes = await this.provider.getSnapshots(symbols.slice(i, i + SNAPSHOT_BATCH));
      for (const quote of quotes) {
        const key = quote.symbol.toUpperCase();
        const at = quote.at.getTime();
        if (at > (this.lastAt.get(key) ?? 0) || !this.cache.get(key)) {
          this.lastAt.set(key, Math.max(at, this.lastAt.get(key) ?? 0));
          this.cache.set(quote);
        }
      }
    }
  }
}
