import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { SymbolId } from '../../instrument/domain/symbol-id';
import {
  MARKET_DATA_PROVIDER,
  MarketDataProvider,
  QuoteListener,
  Unsubscribe,
} from '../provider/market-data-provider.interface';

interface Entry {
  count: number;
  unsub: Unsubscribe;
}

@Injectable()
export class GatewaySubscriptionRegistry implements OnModuleDestroy {
  private readonly entries = new Map<string, Entry>();

  constructor(
    @Inject(MARKET_DATA_PROVIDER)
    private readonly provider: MarketDataProvider,
  ) {}

  acquire(symbolId: SymbolId, listener: QuoteListener): void {
    const key = symbolId.key;
    const entry = this.entries.get(key);
    if (entry) {
      entry.count += 1;
      return;
    }
    const unsub = this.provider.subscribe(symbolId, listener);
    this.entries.set(key, { count: 1, unsub });
  }

  release(symbolKey: string): void {
    const entry = this.entries.get(symbolKey);
    if (!entry) {
      return;
    }
    entry.count -= 1;
    if (entry.count <= 0) {
      entry.unsub();
      this.entries.delete(symbolKey);
    }
  }

  onModuleDestroy(): void {
    for (const entry of this.entries.values()) {
      entry.unsub();
    }
    this.entries.clear();
  }
}
