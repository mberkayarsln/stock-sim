import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Decimal } from 'decimal.js';
import {
  Order,
  OrderSide,
  OrderStatus,
  OrderType,
  TimeInForce,
} from '@prisma/client';
import { Currency } from '../common/money/currency.enum';
import { PrismaService } from '../prisma/prisma.service';
import { PrismaTransaction } from '../common/prisma/transaction';
import { toDecimal, toPrismaDecimal } from '../common/prisma/decimal';
import { InstrumentService } from '../instrument/instrument.service';
import {
  ACCOUNT_CASH_PORT,
  AccountCashPort,
} from '../user/account/account-cash.port';
import { POSITION_PORT, PositionPort } from '../portfolio/position/position.port';
import { assertTransition } from './order-state';
import { blockedCash } from './commission';
import { SubscriptionManager } from './subscription-manager';

export interface PlaceOrderCommand {
  userId: string;
  instrumentId: string;
  side: OrderSide;
  type: OrderType;
  timeInForce: TimeInForce;
  quantity: string;
  limitPrice?: string | null;
}

@Injectable()
export class OrderService {
  private readonly rate: Decimal;

  constructor(
    private readonly prisma: PrismaService,
    private readonly instruments: InstrumentService,
    @Inject(ACCOUNT_CASH_PORT) private readonly cash: AccountCashPort,
    @Inject(POSITION_PORT) private readonly positions: PositionPort,
    private readonly subscriptions: SubscriptionManager,
    config: ConfigService,
  ) {
    this.rate = new Decimal(config.getOrThrow<number>('COMMISSION_RATE'));
  }

  async place(command: PlaceOrderCommand): Promise<Order> {
    const instrument = await this.instruments.findById(command.instrumentId);
    if (!instrument) {
      throw new NotFoundException('Instrument not found');
    }

    const quantity = new Decimal(command.quantity);
    if (quantity.lessThanOrEqualTo(0)) {
      throw new BadRequestException('Quantity must be positive');
    }

    let limitPrice: Decimal | null = null;
    if (command.type === OrderType.LIMIT) {
      if (command.limitPrice == null) {
        throw new BadRequestException('Limit order requires a limit price');
      }
      limitPrice = new Decimal(command.limitPrice);
      if (limitPrice.lessThanOrEqualTo(0)) {
        throw new BadRequestException('Limit price must be positive');
      }
    }

    const currency = instrument.currency;

    const order = await this.prisma.$transaction((tx) =>
      this.createAndActivate(tx, command, quantity, limitPrice, currency),
    );

    if (order.status === OrderStatus.PENDING) {
      this.subscriptions.ensure(command.instrumentId, instrument.symbolId);
    }
    return order;
  }

  async listOrders(userId: string, status?: OrderStatus) {
    return this.prisma.order.findMany({
      where: { userId, ...(status ? { status } : {}) },
      include: { instrument: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async cancel(userId: string, orderId: string): Promise<Order> {
    const order = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({ where: { id: orderId } });
      if (!existing) {
        throw new NotFoundException('Order not found');
      }
      if (existing.userId !== userId) {
        throw new ForbiddenException('Not your order');
      }
      if (existing.status !== OrderStatus.PENDING) {
        throw new BadRequestException('Only pending orders can be cancelled');
      }
      await this.releaseReservation(tx, existing);
      assertTransition(OrderStatus.PENDING, OrderStatus.CANCELLED);
      return tx.order.update({
        where: { id: orderId },
        data: { status: OrderStatus.CANCELLED, cancelledAt: new Date() },
      });
    });

    await this.subscriptions.refresh(order.instrumentId);
    return order;
  }

  async expireDayOrders(): Promise<number> {
    const open = await this.prisma.order.findMany({
      where: { status: OrderStatus.PENDING, timeInForce: TimeInForce.DAY },
    });

    const instrumentIds = new Set<string>();
    for (const order of open) {
      await this.prisma.$transaction(async (tx) => {
        await this.releaseReservation(tx, order);
        assertTransition(OrderStatus.PENDING, OrderStatus.CANCELLED);
        await tx.order.update({
          where: { id: order.id },
          data: { status: OrderStatus.CANCELLED, cancelledAt: new Date() },
        });
      });
      instrumentIds.add(order.instrumentId);
    }

    for (const instrumentId of instrumentIds) {
      await this.subscriptions.refresh(instrumentId);
    }
    return open.length;
  }

  private async createAndActivate(
    tx: PrismaTransaction,
    command: PlaceOrderCommand,
    quantity: Decimal,
    limitPrice: Decimal | null,
    currency: Currency,
  ): Promise<Order> {
    const created = await tx.order.create({
      data: {
        userId: command.userId,
        instrumentId: command.instrumentId,
        side: command.side,
        type: command.type,
        timeInForce: command.timeInForce,
        quantity: toPrismaDecimal(quantity),
        limitPrice: limitPrice ? toPrismaDecimal(limitPrice) : null,
        status: OrderStatus.NEW,
      },
    });

    if (command.type === OrderType.LIMIT && command.side === OrderSide.BUY) {
      const blocked = blockedCash(limitPrice!, quantity, this.rate);
      const available = await this.cash.availableCash(
        tx,
        command.userId,
        currency,
      );
      if (available.lessThan(blocked)) {
        return this.rejectInTx(tx, created.id, 'Insufficient funds');
      }
      await this.cash.block(tx, command.userId, currency, blocked);
    }

    if (command.type === OrderType.LIMIT && command.side === OrderSide.SELL) {
      const available = await this.positions.availableToSell(
        tx,
        command.userId,
        command.instrumentId,
      );
      if (available.lessThan(quantity)) {
        return this.rejectInTx(tx, created.id, 'Insufficient position');
      }
      await this.positions.reserve(
        tx,
        command.userId,
        command.instrumentId,
        quantity,
      );
    }

    assertTransition(OrderStatus.NEW, OrderStatus.PENDING);
    return tx.order.update({
      where: { id: created.id },
      data: { status: OrderStatus.PENDING },
    });
  }

  private async releaseReservation(
    tx: PrismaTransaction,
    order: Order,
  ): Promise<void> {
    if (order.type !== OrderType.LIMIT) {
      return;
    }
    if (order.side === OrderSide.BUY && order.limitPrice) {
      const blocked = blockedCash(
        toDecimal(order.limitPrice),
        toDecimal(order.quantity),
        this.rate,
      );
      const instrument = await tx.instrument.findUnique({
        where: { id: order.instrumentId },
      });
      const currency = (instrument?.currency ??
        Currency.USD) as unknown as Currency;
      await this.cash.release(tx, order.userId, currency, blocked);
    }
    if (order.side === OrderSide.SELL) {
      await this.positions.release(
        tx,
        order.userId,
        order.instrumentId,
        toDecimal(order.quantity),
      );
    }
  }

  private async rejectInTx(
    tx: PrismaTransaction,
    orderId: string,
    reason: string,
  ): Promise<Order> {
    assertTransition(OrderStatus.NEW, OrderStatus.REJECTED);
    return tx.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.REJECTED, rejectReason: reason },
    });
  }
}
