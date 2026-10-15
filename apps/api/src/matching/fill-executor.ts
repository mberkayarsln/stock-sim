import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Order, Prisma } from '@prisma/client';
import { PrismaTx } from '../common/prisma/transaction';
import { AccountCashService } from '../portfolio/account/account-cash.service';
import { PositionService } from '../portfolio/position/position.service';
import { TradeCosts } from './trade-costs';
import { Contract } from './contract';
import { notionalOf } from '../common/money/notional';
import { ORDER_FILLED } from './events';
import { transitionOpenOrder } from './order-transition';

interface BuyOptions {
  releaseReservedCash?: Prisma.Decimal;
}

interface SellOptions {
  releaseReservedQuantity?: Prisma.Decimal;
  settlement?: boolean;
}

@Injectable()
export class FillExecutor {
  constructor(
    private readonly cash: AccountCashService,
    private readonly positions: PositionService,
    private readonly costs: TradeCosts,
    private readonly emitter: EventEmitter2,
  ) {}

  async fillBuy(
    tx: PrismaTx,
    order: Order,
    fillPrice: Prisma.Decimal,
    contract: Contract,
    options: BuyOptions = {},
  ): Promise<Order> {
    const { currency, multiplier } = contract;
    const notional = notionalOf(fillPrice, order.quantity, multiplier);
    const commission = this.costs.commission(contract, notional, order.quantity);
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
    contract: Contract,
    options: SellOptions = {},
  ): Promise<Order> {
    const { currency, multiplier } = contract;
    const position = await tx.position.findUnique({
      where: { userId_instrumentId: { userId: order.userId, instrumentId: order.instrumentId } },
    });
    const avgCost = position?.avgCost ?? new Prisma.Decimal(0);
    const notional = notionalOf(fillPrice, order.quantity, multiplier);
    const commission = options.settlement ? new Prisma.Decimal(0) : this.costs.commission(contract, notional, order.quantity);
    const net = notional.minus(commission);
    const realized = notionalOf(fillPrice.minus(avgCost), order.quantity, multiplier).minus(commission);

    if (options.releaseReservedQuantity) {
      await this.positions.release(tx, order.userId, order.instrumentId, options.releaseReservedQuantity);
    }
    await this.positions.applySell(tx, order.userId, order.instrumentId, order.quantity);
    await this.cash.credit(tx, order.userId, currency, net);

    return this.markFilled(tx, order, fillPrice, commission, realized, options.settlement === true);
  }

  private async markFilled(
    tx: PrismaTx,
    order: Order,
    fillPrice: Prisma.Decimal,
    commission: Prisma.Decimal,
    realizedPnl: Prisma.Decimal | null,
    settlement = false,
  ): Promise<Order> {
    const updated = await transitionOpenOrder(tx, order.id, {
      status: 'FILLED',
      filledPrice: fillPrice,
      filledQuantity: order.quantity,
      commission,
      realizedPnl,
      filledAt: new Date(),
    });
    this.emitter.emit(ORDER_FILLED, { orderId: order.id, userId: order.userId, ...(settlement ? { settlement } : {}) });
    return updated;
  }
}
