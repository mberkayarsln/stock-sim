import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Decimal } from 'decimal.js';
import { OrderSide, OrderStatus, OrderType } from '@prisma/client';
import { Currency } from '../common/money/currency.enum';
import { PrismaService } from '../prisma/prisma.service';
import { PrismaTransaction } from '../common/prisma/transaction';
import { toPrismaDecimal } from '../common/prisma/decimal';
import {
  ACCOUNT_CASH_PORT,
  AccountCashPort,
} from '../user/account/account-cash.port';
import { POSITION_PORT, PositionPort } from '../portfolio/position/position.port';
import { assertTransition } from './order-state';
import { blockedCash, computeCommission } from './commission';

export interface FillContext {
  orderId: string;
  userId: string;
  instrumentId: string;
  side: OrderSide;
  type: OrderType;
  quantity: Decimal;
  limitPrice: Decimal | null;
  currency: Currency;
  fillPrice: Decimal;
}

export type FillResult =
  | {
      status: 'FILLED';
      fillPrice: Decimal;
      commission: Decimal;
      realizedPnl: Decimal | null;
    }
  | { status: 'REJECTED'; reason: string };

@Injectable()
export class FillExecutor {
  private readonly rate: Decimal;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(ACCOUNT_CASH_PORT) private readonly cash: AccountCashPort,
    @Inject(POSITION_PORT) private readonly positions: PositionPort,
    config: ConfigService,
  ) {
    this.rate = new Decimal(config.getOrThrow<number>('COMMISSION_RATE'));
  }

  async execute(ctx: FillContext): Promise<FillResult> {
    return this.prisma.$transaction((tx) =>
      ctx.side === OrderSide.BUY
        ? this.executeBuy(tx, ctx)
        : this.executeSell(tx, ctx),
    );
  }

  private async executeBuy(
    tx: PrismaTransaction,
    ctx: FillContext,
  ): Promise<FillResult> {
    const notional = ctx.fillPrice.times(ctx.quantity);
    const commission = computeCommission(notional, this.rate);
    const cost = notional.plus(commission);

    if (ctx.type === OrderType.MARKET) {
      const available = await this.cash.availableCash(
        tx,
        ctx.userId,
        ctx.currency,
      );
      if (available.lessThan(cost)) {
        return this.reject(tx, ctx.orderId, 'Insufficient funds');
      }
      await this.cash.debit(tx, ctx.userId, ctx.currency, cost);
    } else {
      await this.cash.debit(tx, ctx.userId, ctx.currency, cost);
      await this.cash.release(
        tx,
        ctx.userId,
        ctx.currency,
        this.blockedForLimitBuy(ctx),
      );
    }

    await this.positions.applyBuy(
      tx,
      ctx.userId,
      ctx.instrumentId,
      ctx.quantity,
      ctx.fillPrice,
    );

    await this.markFilled(tx, ctx, commission, null);
    return {
      status: 'FILLED',
      fillPrice: ctx.fillPrice,
      commission,
      realizedPnl: null,
    };
  }

  private async executeSell(
    tx: PrismaTransaction,
    ctx: FillContext,
  ): Promise<FillResult> {
    const notional = ctx.fillPrice.times(ctx.quantity);
    const commission = computeCommission(notional, this.rate);
    const proceeds = notional.minus(commission);
    const fromReserved = ctx.type === OrderType.LIMIT;

    if (ctx.type === OrderType.MARKET) {
      const available = await this.positions.availableToSell(
        tx,
        ctx.userId,
        ctx.instrumentId,
      );
      if (available.lessThan(ctx.quantity)) {
        return this.reject(tx, ctx.orderId, 'Insufficient position');
      }
    }

    const realized = await this.positions.applySell(
      tx,
      ctx.userId,
      ctx.instrumentId,
      ctx.quantity,
      ctx.fillPrice,
      commission,
      fromReserved,
    );

    await this.cash.credit(tx, ctx.userId, ctx.currency, proceeds);
    await this.markFilled(tx, ctx, commission, realized);
    return {
      status: 'FILLED',
      fillPrice: ctx.fillPrice,
      commission,
      realizedPnl: realized,
    };
  }

  private blockedForLimitBuy(ctx: FillContext): Decimal {
    const limit = ctx.limitPrice ?? ctx.fillPrice;
    return blockedCash(limit, ctx.quantity, this.rate);
  }

  private async markFilled(
    tx: PrismaTransaction,
    ctx: FillContext,
    commission: Decimal,
    realized: Decimal | null,
  ): Promise<void> {
    assertTransition(OrderStatus.PENDING, OrderStatus.FILLED);
    await tx.order.update({
      where: { id: ctx.orderId },
      data: {
        status: OrderStatus.FILLED,
        filledPrice: toPrismaDecimal(ctx.fillPrice),
        filledQuantity: toPrismaDecimal(ctx.quantity),
        commission: toPrismaDecimal(commission),
        realizedPnl: realized ? toPrismaDecimal(realized) : null,
        filledAt: new Date(),
      },
    });
  }

  private async reject(
    tx: PrismaTransaction,
    orderId: string,
    reason: string,
  ): Promise<FillResult> {
    assertTransition(OrderStatus.PENDING, OrderStatus.REJECTED);
    await tx.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.REJECTED, rejectReason: reason },
    });
    return { status: 'REJECTED', reason };
  }
}
