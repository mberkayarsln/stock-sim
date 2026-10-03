import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Currency, Order, Prisma } from '@prisma/client';
import { AppConfig } from '../config/app-config';
import { PrismaTx } from '../common/prisma/transaction';
import { AccountCashService } from '../portfolio/account/account-cash.service';
import { PositionService } from '../portfolio/position/position.service';
import { commissionFor } from './commission';
import { ORDER_FILLED } from './events';
import { transitionOpenOrder } from './order-transition';

interface BuyOptions {
  releaseReservedCash?: Prisma.Decimal;
}

interface SellOptions {
  releaseReservedQuantity?: Prisma.Decimal;
}

@Injectable()
export class FillExecutor {
  constructor(
    private readonly cash: AccountCashService,
    private readonly positions: PositionService,
    private readonly config: AppConfig,
    private readonly emitter: EventEmitter2,
  ) {}

  private rate(): Prisma.Decimal {
    return new Prisma.Decimal(this.config.COMMISSION_RATE);
  }

  async fillBuy(
    tx: PrismaTx,
    order: Order,
    fillPrice: Prisma.Decimal,
    currency: Currency,
    options: BuyOptions = {},
  ): Promise<Order> {
    const notional = fillPrice.times(order.quantity);
    const commission = commissionFor(notional, this.rate());
    const total = notional.plus(commission);

    if (options.releaseReservedCash) {
      await this.cash.release(tx, order.userId, currency, options.releaseReservedCash);
    }
    await this.cash.debit(tx, order.userId, currency, total);
    await this.positions.applyBuy(tx, order.userId, order.instrumentId, order.quantity, fillPrice);

    return this.markFilled(tx, order, fillPrice, commission, null);
  }

  async fillSell(
    tx: PrismaTx,
    order: Order,
    fillPrice: Prisma.Decimal,
    currency: Currency,
    options: SellOptions = {},
  ): Promise<Order> {
    const position = await tx.position.findUnique({
      where: { userId_instrumentId: { userId: order.userId, instrumentId: order.instrumentId } },
    });
    const avgCost = position?.avgCost ?? new Prisma.Decimal(0);
    const notional = fillPrice.times(order.quantity);
    const commission = commissionFor(notional, this.rate());
    const net = notional.minus(commission);
    const realized = fillPrice.minus(avgCost).times(order.quantity).minus(commission);

    if (options.releaseReservedQuantity) {
      await this.positions.release(tx, order.userId, order.instrumentId, options.releaseReservedQuantity);
    }
    await this.positions.applySell(tx, order.userId, order.instrumentId, order.quantity);
    await this.cash.credit(tx, order.userId, currency, net);

    return this.markFilled(tx, order, fillPrice, commission, realized);
  }

  private async markFilled(
    tx: PrismaTx,
    order: Order,
    fillPrice: Prisma.Decimal,
    commission: Prisma.Decimal,
    realizedPnl: Prisma.Decimal | null,
  ): Promise<Order> {
    const updated = await transitionOpenOrder(tx, order.id, {
      status: 'FILLED',
      filledPrice: fillPrice,
      filledQuantity: order.quantity,
      commission,
      realizedPnl,
      filledAt: new Date(),
    });
    this.emitter.emit(ORDER_FILLED, { orderId: order.id, userId: order.userId });
    return updated;
  }
}
