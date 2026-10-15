import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { Cron } from '@nestjs/schedule';
import { Order, OrderSide, OrderType, Prisma } from '@prisma/client';
import { Contract, contractOf } from './contract';
import { notionalOf } from '../common/money/notional';
import { PrismaService } from '../prisma/prisma.service';
import { PrismaTx } from '../common/prisma/transaction';
import { AppConfig } from '../config/app-config';
import { AccountCashService } from '../portfolio/account/account-cash.service';
import { PositionService } from '../portfolio/position/position.service';
import { PRICE_TICK } from '../marketdata/events';
import { Quote } from '../marketdata/domain/quote';
import { MarketCalendar } from './calendar/market-calendar';
import { FillExecutor } from './fill-executor';
import { ORDER_EXPIRED, ORDER_REJECTED } from './events';
import { limitFillPrice } from './limit-condition';
import { OrderNoLongerOpenError, transitionOpenOrder } from './order-transition';
import { PendingOrderBook } from './pending-order-book';

@Injectable()
export class MatchingOrchestrator {
  private readonly logger = new Logger(MatchingOrchestrator.name);
  private readonly inFlight = new Set<string>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
    private readonly calendar: MarketCalendar,
    private readonly fills: FillExecutor,
    private readonly cash: AccountCashService,
    private readonly positions: PositionService,
    private readonly emitter: EventEmitter2,
    private readonly book: PendingOrderBook,
  ) {}

  private rate(): Prisma.Decimal {
    return new Prisma.Decimal(this.config.COMMISSION_RATE);
  }

  @OnEvent(PRICE_TICK)
  async onTick(quote: Quote): Promise<void> {
    if (!this.calendar.isOpen(new Date())) {
      return;
    }
    for (const { order, contract } of this.book.forSymbol(quote.symbol)) {
      if (quote.at.getTime() <= order.createdAt.getTime() || this.inFlight.has(order.id)) {
        continue;
      }
      if (order.type === OrderType.LIMIT && !limitFillPrice(order.side, quote.price, order.limitPrice!)) {
        continue;
      }
      this.inFlight.add(order.id);
      try {
        await this.evaluate(order, contract, quote.price);
      } finally {
        this.inFlight.delete(order.id);
      }
    }
  }

  @Cron('0 16 * * 1-5', { timeZone: 'America/New_York' })
  async expireDayOrders(): Promise<void> {
    const orders = await this.prisma.order.findMany({
      where: { status: 'PENDING', timeInForce: 'DAY' },
      include: { instrument: true },
    });
    let expired = 0;
    for (const order of orders) {
      try {
        await this.prisma.$transaction((tx) => this.cancelWithReserves(tx, order, contractOf(order.instrument)));
      } catch (error) {
        if (!(error instanceof OrderNoLongerOpenError)) throw error;
        this.book.remove(order.id);
        continue;
      }
      this.book.remove(order.id);
      expired += 1;
      this.emitter.emit(ORDER_EXPIRED, { orderId: order.id, userId: order.userId });
    }
    if (expired > 0) {
      this.logger.log(`Expired ${expired} DAY orders`);
    }
  }

  private async evaluate(order: Order, contract: Contract, price: Prisma.Decimal): Promise<void> {
    try {
      if (await this.evaluateInTransaction(order, contract, price)) {
        this.book.remove(order.id);
      }
    } catch (error) {
      if (!(error instanceof OrderNoLongerOpenError)) throw error;
      this.book.remove(order.id);
    }
  }

  private evaluateInTransaction(order: Order, contract: Contract, price: Prisma.Decimal): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const fresh = await tx.order.findUnique({ where: { id: order.id } });
      if (!fresh || fresh.status !== 'PENDING') {
        return true;
      }

      if (order.type === OrderType.MARKET) {
        await this.evaluateMarket(tx, order, contract, price);
        return true;
      }

      const fillPrice = limitFillPrice(order.side, price, order.limitPrice!);
      if (!fillPrice) {
        return false;
      }
      if (order.side === OrderSide.BUY) {
        const notional = notionalOf(order.limitPrice!, order.quantity, contract.multiplier);
        const blocked = notional.plus(notional.times(this.rate()));
        await this.fills.fillBuy(tx, order, fillPrice, contract, { releaseReservedCash: blocked });
      } else {
        await this.fills.fillSell(tx, order, fillPrice, contract, { releaseReservedQuantity: order.quantity });
      }
      return true;
    });
  }

  private async evaluateMarket(
    tx: PrismaTx,
    order: Order,
    contract: Contract,
    price: Prisma.Decimal,
  ): Promise<void> {
    const { currency } = contract;
    if (order.side === OrderSide.BUY) {
      const notional = notionalOf(price, order.quantity, contract.multiplier);
      const total = notional.plus(notional.times(this.rate()));
      const available = await this.cash.availableWithin(tx, order.userId, currency);
      if (available.lessThan(total)) {
        await transitionOpenOrder(tx, order.id, { status: 'REJECTED', rejectReason: 'Insufficient funds' });
        this.emitter.emit(ORDER_REJECTED, { orderId: order.id, userId: order.userId });
        return;
      }
      await this.fills.fillBuy(tx, order, price, contract);
    } else {
      const availableQty = await this.positions.availableWithin(tx, order.userId, order.instrumentId);
      if (availableQty.lessThan(order.quantity)) {
        await transitionOpenOrder(tx, order.id, { status: 'REJECTED', rejectReason: 'Insufficient position' });
        this.emitter.emit(ORDER_REJECTED, { orderId: order.id, userId: order.userId });
        return;
      }
      await this.fills.fillSell(tx, order, price, contract);
    }
  }

  private async cancelWithReserves(tx: PrismaTx, order: Order, contract: Contract): Promise<void> {
    const { currency } = contract;
    if (order.type === OrderType.LIMIT && order.limitPrice) {
      if (order.side === OrderSide.BUY) {
        const notional = notionalOf(order.limitPrice, order.quantity, contract.multiplier);
        const blocked = notional.plus(notional.times(this.rate()));
        await this.cash.release(tx, order.userId, currency, blocked);
      } else {
        await this.positions.release(tx, order.userId, order.instrumentId, order.quantity);
      }
    }
    await transitionOpenOrder(tx, order.id, { status: 'CANCELLED', cancelledAt: new Date() });
  }
}
