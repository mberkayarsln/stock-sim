import {
  Inject,
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { OrderStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SymbolId } from '../instrument/domain/symbol-id';
import { InstrumentService } from '../instrument/instrument.service';
import {
  MARKET_DATA_PROVIDER,
  MarketDataProvider,
  Unsubscribe,
} from '../marketdata/provider/market-data-provider.interface';
import { PRICE_SNAPSHOT, PriceSnapshotEvent } from './events';

@Injectable()
export class SubscriptionManager implements OnModuleInit, OnModuleDestroy {
  private readonly subs = new Map<string, Unsubscribe>();

  constructor(
    @Inject(MARKET_DATA_PROVIDER)
    private readonly provider: MarketDataProvider,
    private readonly prisma: PrismaService,
    private readonly instruments: InstrumentService,
    private readonly emitter: EventEmitter2,
  ) {}

  async onModuleInit(): Promise<void> {
    const open = await this.prisma.order.findMany({
      where: { status: OrderStatus.PENDING },
      distinct: ['instrumentId'],
      select: { instrumentId: true },
    });
    for (const row of open) {
      const instrument = await this.instruments.findById(row.instrumentId);
      if (instrument) {
        this.ensure(row.instrumentId, instrument.symbolId);
      }
    }
  }

  onModuleDestroy(): void {
    for (const unsub of this.subs.values()) {
      unsub();
    }
    this.subs.clear();
  }

  ensure(instrumentId: string, symbolId: SymbolId): void {
    if (this.subs.has(instrumentId)) {
      return;
    }
    const unsub = this.provider.subscribe(symbolId, (quote) => {
      const event: PriceSnapshotEvent = { instrumentId, quote };
      this.emitter.emit(PRICE_SNAPSHOT, event);
    });
    this.subs.set(instrumentId, unsub);
  }

  async refresh(instrumentId: string): Promise<void> {
    const unsub = this.subs.get(instrumentId);
    if (!unsub) {
      return;
    }
    const count = await this.prisma.order.count({
      where: { instrumentId, status: OrderStatus.PENDING },
    });
    if (count === 0) {
      unsub();
      this.subs.delete(instrumentId);
    }
  }
}
