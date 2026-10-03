import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Currency, Order } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { MarketSubscriptions } from '../marketdata/market-subscriptions.service';

export interface PendingEntry {
  order: Order;
  symbol: string;
  currency: Currency;
}

@Injectable()
export class PendingOrderBook implements OnApplicationBootstrap {
  private readonly logger = new Logger(PendingOrderBook.name);
  private readonly bySymbol = new Map<string, Map<string, PendingEntry>>();
  private readonly symbolOf = new Map<string, string>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly subscriptions: MarketSubscriptions,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const orders = await this.prisma.order.findMany({ where: { status: 'PENDING' }, include: { instrument: true } });
    for (const order of orders) {
      this.add(order, order.instrument.symbol, order.instrument.currency);
    }
    if (orders.length > 0) {
      this.logger.log(`Tracking ${orders.length} pending orders across ${this.bySymbol.size} symbols`);
    }
  }

  add(order: Order, symbol: string, currency: Currency): void {
    if (this.symbolOf.has(order.id)) {
      return;
    }
    const key = symbol.toUpperCase();
    let entries = this.bySymbol.get(key);
    if (!entries) {
      entries = new Map();
      this.bySymbol.set(key, entries);
      this.subscriptions.hold(key);
    }
    entries.set(order.id, { order, symbol: key, currency });
    this.symbolOf.set(order.id, key);
  }

  remove(orderId: string): void {
    const key = this.symbolOf.get(orderId);
    if (!key) {
      return;
    }
    this.symbolOf.delete(orderId);
    const entries = this.bySymbol.get(key);
    entries?.delete(orderId);
    if (entries && entries.size === 0) {
      this.bySymbol.delete(key);
      this.subscriptions.release(key);
    }
  }

  forSymbol(symbol: string): PendingEntry[] {
    return [...(this.bySymbol.get(symbol.toUpperCase())?.values() ?? [])];
  }
}
