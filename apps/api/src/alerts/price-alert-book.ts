import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { PriceAlert } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { MarketSubscriptions } from '../marketdata/market-subscriptions.service';
import { PRICE_TICK } from '../marketdata/events';
import { Quote } from '../marketdata/domain/quote';
import { USER_DELETED, UserDeletedEvent } from '../user/user.events';
import { PRICE_ALERT_TRIGGERED, PriceAlertTriggeredEvent } from './events';

export function alertReached(alert: Pick<PriceAlert, 'direction' | 'targetPrice'>, price: Quote['price']): boolean {
  return alert.direction === 'ABOVE' ? price.greaterThanOrEqualTo(alert.targetPrice) : price.lessThanOrEqualTo(alert.targetPrice);
}

@Injectable()
export class PriceAlertBook implements OnApplicationBootstrap {
  private readonly logger = new Logger(PriceAlertBook.name);
  private readonly bySymbol = new Map<string, Map<string, PriceAlert>>();
  private readonly symbolOf = new Map<string, string>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly subscriptions: MarketSubscriptions,
    private readonly emitter: EventEmitter2,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const alerts = await this.prisma.priceAlert.findMany({ where: { triggeredAt: null }, include: { instrument: true } });
    for (const alert of alerts) {
      this.add(alert, alert.instrument.symbol);
    }
    if (alerts.length > 0) {
      this.logger.log(`Tracking ${alerts.length} price alerts across ${this.bySymbol.size} symbols`);
    }
  }

  add(alert: PriceAlert, symbol: string): void {
    if (this.symbolOf.has(alert.id)) return;
    const key = symbol.toUpperCase();
    let entries = this.bySymbol.get(key);
    if (!entries) {
      entries = new Map();
      this.bySymbol.set(key, entries);
      this.subscriptions.hold(key);
    }
    entries.set(alert.id, alert);
    this.symbolOf.set(alert.id, key);
  }

  remove(alertId: string): void {
    const key = this.symbolOf.get(alertId);
    if (!key) return;
    this.symbolOf.delete(alertId);
    const entries = this.bySymbol.get(key);
    entries?.delete(alertId);
    if (entries && entries.size === 0) {
      this.bySymbol.delete(key);
      this.subscriptions.release(key);
    }
  }

  @OnEvent(USER_DELETED)
  removeUser(event: UserDeletedEvent): void {
    const ids = [...this.bySymbol.values()].flatMap((entries) =>
      [...entries.values()].filter((a) => a.userId === event.userId).map((a) => a.id),
    );
    ids.forEach((id) => this.remove(id));
  }

  @OnEvent(PRICE_TICK)
  async onTick(quote: Quote): Promise<void> {
    const entries = this.bySymbol.get(quote.symbol.toUpperCase());
    if (!entries) return;
    for (const alert of [...entries.values()]) {
      if (quote.at.getTime() <= alert.createdAt.getTime() || !alertReached(alert, quote.price)) continue;
      this.remove(alert.id);
      const { count } = await this.prisma.priceAlert.updateMany({
        where: { id: alert.id, triggeredAt: null },
        data: { triggeredAt: new Date(), triggeredPrice: quote.price },
      });
      if (count === 1) {
        this.emitter.emit(PRICE_ALERT_TRIGGERED, { alertId: alert.id, userId: alert.userId } satisfies PriceAlertTriggeredEvent);
      }
    }
  }
}
