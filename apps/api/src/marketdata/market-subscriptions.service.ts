import { Inject, Injectable } from '@nestjs/common';
import { SubscriptionRegistry } from './gateway/subscription.registry';
import { AlpacaOptionsStream } from './options/alpaca-options.stream';
import { parseOcc } from './options/occ-symbol';
import { MARKET_DATA_PROVIDER, MarketDataProvider } from './provider/market-data-provider.interface';

const isOption = (symbol: string): boolean => parseOcc(symbol) !== null;

@Injectable()
export class MarketSubscriptions {
  constructor(
    private readonly registry: SubscriptionRegistry,
    @Inject(MARKET_DATA_PROVIDER) private readonly provider: MarketDataProvider,
    private readonly options: AlpacaOptionsStream,
  ) {}

  hold(symbol: string): void {
    const key = symbol.toUpperCase();
    if (!this.registry.acquire(key)) return;
    if (isOption(key)) this.options.subscribe([key]);
    else this.provider.subscribe([key]);
  }

  release(symbol: string): void {
    const key = symbol.toUpperCase();
    if (!this.registry.release(key)) return;
    if (isOption(key)) {
      this.options.unsubscribe([key]);
      this.options.subscribe(this.registry.symbols().filter(isOption));
    } else {
      this.provider.unsubscribe([key]);
    }
  }
}
