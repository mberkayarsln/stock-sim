import { Inject, Injectable } from '@nestjs/common';
import { SubscriptionRegistry } from './gateway/subscription.registry';
import { MARKET_DATA_PROVIDER, MarketDataProvider } from './provider/market-data-provider.interface';

@Injectable()
export class MarketSubscriptions {
  constructor(
    private readonly registry: SubscriptionRegistry,
    @Inject(MARKET_DATA_PROVIDER) private readonly provider: MarketDataProvider,
  ) {}

  hold(symbol: string): void {
    if (this.registry.acquire(symbol)) {
      this.provider.subscribe([symbol.toUpperCase()]);
    }
  }

  release(symbol: string): void {
    if (this.registry.release(symbol)) {
      this.provider.unsubscribe([symbol.toUpperCase()]);
    }
  }
}
