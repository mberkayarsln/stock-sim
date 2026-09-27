import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { Cron } from '@nestjs/schedule';
import { Currency, Order, OrderSide, OrderType, Prisma } from '@prisma/client';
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

@Injectable()
export class MatchingOrchestrator {
  private readonly logger = new Logger(MatchingOrchestrator.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
    private readonly calendar: MarketCalendar,
    private readonly fills: FillExecutor,
    private readonly cash: AccountCashService,
    private readonly positions: PositionService,
    private readonly emitter: EventEmitter2,
  ) {}

  private rate(): Prisma.Decimal {
    return new Prisma.Decimal(this.config.COMMISSION_RATE);
  }

  @OnEvent(PRICE_TICK)
  async onTick(quote: Quote): Promise<void> {
    if (!this.calendar.isOpen(new Date())) {
      return;
    }
    const instruments = await this.prisma.instrument.findMany({
      where: { symbol: quote.symbol.toUpperCase() },
    });
    if (instruments.length === 0) {
      return;
    }
    const orders = await this.prisma.order.findMany({
      where: { status: 'PENDING', instrumentId: { in: instruments.map((i) => i.id) } },
    });
    for (const order of orders) {
      if (quote.at.getTime() <= order.createdAt.getTime()) {
        continue;
      }
      const currency = instruments.find((i) => i.id === order.instrumentId)!.currency;
      await this.evaluate(order, currency, quote.price);
    }
  }

  @Cron('0 16 * * 1-5', { timeZone: 'America/New_York' })
  async expireDayOrders(): Promise<void> {
    const orders = await this.prisma.order.findMany({
      where: { status: 'PENDING', timeInForce: 'DAY' },
      include: { instrument: true },
    });
    for (const order of orders) {
      await this.prisma.$transaction((tx) => this.cancelWithReserves(tx, order, order.instrument.currency));
      this.emitter.emit(ORDER_EXPIRED, { orderId: order.id, userId: order.userId });
    }
    if (orders.length > 0) {
      this.logger.log(`Expired ${orders.length} DAY orders`);
    }
  }

  private async evaluate(order: Order, currency: Currency, price: Prisma.Decimal): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const fresh = await tx.order.findUnique({ where: { id: order.id } });
      if (!fresh || fresh.status !== 'PENDING') {
        return;
      }

      if (order.type === OrderType.MARKET) {
        await this.evaluateMarket(tx, order, currency, price);
        return;
      }

      const fillPrice = limitFillPrice(order.side, price, order.limitPrice!);
      if (!fillPrice) {
        return;
      }
      if (order.side === OrderSide.BUY) {
        const notional = order.limitPrice!.times(order.quantity);
        const blocked = notional.plus(notional.times(this.rate()));
        await this.fills.fillBuy(tx, order, fillPrice, currency, { releaseReservedCash: blocked });
      } else {
        await this.fills.fillSell(tx, order, fillPrice, currency, { releaseReservedQuantity: order.quantity });
      }
    });
  }

  private async evaluateMarket(
    tx: PrismaTx,
    order: Order,
    currency: Currency,
    price: Prisma.Decimal,
  ): Promise<void> {
    if (order.side === OrderSide.BUY) {
      const notional = price.times(order.quantity);
      const total = notional.plus(notional.times(this.rate()));
      const available = await this.cash.availableWithin(tx, order.userId, currency);
      if (available.lessThan(total)) {
        await tx.order.update({ where: { id: order.id }, data: { status: 'REJECTED', rejectReason: 'Insufficient funds' } });
        this.emitter.emit(ORDER_REJECTED, { orderId: order.id, userId: order.userId });
        return;
      }
      await this.fills.fillBuy(tx, order, price, currency);
    } else {
      const availableQty = await this.positions.availableWithin(tx, order.userId, order.instrumentId);
      if (availableQty.lessThan(order.quantity)) {
        await tx.order.update({ where: { id: order.id }, data: { status: 'REJECTED', rejectReason: 'Insufficient position' } });
        this.emitter.emit(ORDER_REJECTED, { orderId: order.id, userId: order.userId });
        return;
      }
      await this.fills.fillSell(tx, order, price, currency);
    }
  }

  private async cancelWithReserves(tx: PrismaTx, order: Order, currency: Currency): Promise<void> {
    if (order.type === OrderType.LIMIT && order.limitPrice) {
      if (order.side === OrderSide.BUY) {
        const notional = order.limitPrice.times(order.quantity);
        const blocked = notional.plus(notional.times(this.rate()));
        await this.cash.release(tx, order.userId, currency, blocked);
      } else {
        await this.positions.release(tx, order.userId, order.instrumentId, order.quantity);
      }
    }
    await tx.order.update({
      where: { id: order.id },
      data: { status: 'CANCELLED', cancelledAt: new Date() },
    });
  }
}
