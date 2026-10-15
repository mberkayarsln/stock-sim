import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Order } from '@prisma/client';
import { Contract, contractOf } from './contract';

const isOption = (contract: Contract): boolean => contract.type === 'OPTION';
import { PrismaService } from '../prisma/prisma.service';
import { MarketSubscriptions } from '../marketdata/market-subscriptions.service';
import { USER_DELETED, UserDeletedEvent } from '../user/user.events';

export interface PendingEntry {
  order: Order;
  symbol: string;
  contract: Contract;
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
      this.add(order, order.instrument.symbol, contractOf(order.instrument));
    }
    if (orders.length > 0) {
      this.logger.log(`Tracking ${orders.length} pending orders across ${this.bySymbol.size} symbols`);
    }
  }

  add(order: Order, symbol: string, contract: Contract): void {
    if (this.symbolOf.has(order.id)) {
      return;
    }
    const key = symbol.toUpperCase();
    let entries = this.bySymbol.get(key);
    if (!entries) {
      entries = new Map();
      this.bySymbol.set(key, entries);
      if (!isOption(contract)) this.subscriptions.hold(key);
    }
    entries.set(order.id, { order, symbol: key, contract });
    this.symbolOf.set(order.id, key);
  }

  remove(orderId: string): void {
    const key = this.symbolOf.get(orderId);
    if (!key) {
      return;
    }
    this.symbolOf.delete(orderId);
    const entries = this.bySymbol.get(key);
    const removed = entries?.get(orderId);
    entries?.delete(orderId);
    if (entries && entries.size === 0) {
      this.bySymbol.delete(key);
      if (!removed || !isOption(removed.contract)) this.subscriptions.release(key);
    }
  }

  @OnEvent(USER_DELETED)
  removeUser(event: UserDeletedEvent): void {
    const ids = [...this.bySymbol.values()].flatMap((entries) =>
      [...entries.values()].filter((e) => e.order.userId === event.userId).map((e) => e.order.id),
    );
    ids.forEach((id) => this.remove(id));
  }

  options(): PendingEntry[] {
    return [...this.bySymbol.values()].flatMap((entries) => [...entries.values()]).filter((entry) => isOption(entry.contract));
  }

  forSymbol(symbol: string): PendingEntry[] {
    return [...(this.bySymbol.get(symbol.toUpperCase())?.values() ?? [])];
  }
}
