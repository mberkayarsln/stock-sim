import { contractOf } from './contract';
import { TradeCosts } from './trade-costs';
import { OptionPricer } from './option-pricer';
import { etDate, etDayStart } from '../common/time/et-date';
import { EntitlementService } from '../billing/entitlement.service';
import { ProRequiredException } from '../billing/pro-required.exception';
import { FREE_OPTION_BUYS_PER_DAY } from '../billing/pro-limits';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Currency, OrderSide, OrderType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PrismaTx } from '../common/prisma/transaction';
import { D } from '../common/prisma/decimal';
import { InstrumentService } from '../instrument/instrument.service';
import { behaviorFor } from '../instrument/domain/instrument-behavior';
import { AccountCashService } from '../portfolio/account/account-cash.service';
import { PositionService } from '../portfolio/position/position.service';
import { MarketQuoteService } from '../marketdata/market-quote.service';
import { MarketCalendar } from './calendar/market-calendar';
import { FillExecutor } from './fill-executor';
import { OrderNoLongerOpenError, transitionOpenOrder } from './order-transition';
import { PendingOrderBook } from './pending-order-book';
import { ORDER_REJECTED } from './events';
import { PlaceOrderDto } from './dto/place-order.dto';
import { OrderView } from './order-view';
import { toOrderView } from './order.mapper';

@Injectable()
export class OrderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly instruments: InstrumentService,
    private readonly quotes: MarketQuoteService,
    private readonly calendar: MarketCalendar,
    private readonly cash: AccountCashService,
    private readonly positions: PositionService,
    private readonly fills: FillExecutor,
    private readonly emitter: EventEmitter2,
    private readonly book: PendingOrderBook,
    private readonly costs: TradeCosts,
    private readonly optionPricer: OptionPricer,
    private readonly entitlements: EntitlementService,
  ) {}

  async assertOptionQuota(userId: string, now = new Date()): Promise<void> {
    if (!(await this.entitlements.limited(userId, now))) return;
    if ((await this.optionBuysToday(userId, now)) >= FREE_OPTION_BUYS_PER_DAY) throw new ProRequiredException('OPTIONS');
  }

  optionBuysToday(userId: string, now = new Date()): Promise<number> {
    return this.prisma.order.count({
      where: { userId, side: OrderSide.BUY, status: { in: ['NEW', 'PENDING', 'FILLED'] }, createdAt: { gte: etDayStart(now) }, instrument: { type: 'OPTION' } },
    });
  }

  async place(userId: string, dto: PlaceOrderDto): Promise<OrderView> {
    const instrument = await this.instruments.findById(dto.instrumentId);
    const currency = instrument.currency;
    const contract = contractOf(instrument);
    const quantity = behaviorFor(instrument.type).normalizeQuantity(D(dto.quantity));
    if (!quantity.greaterThan(0)) {
      throw new BadRequestException('Quantity must be positive');
    }

    const limit = dto.type === OrderType.LIMIT ? D(dto.limitPrice!) : null;
    if (dto.type === OrderType.LIMIT && (!limit || !limit.greaterThan(0))) {
      throw new BadRequestException('limitPrice is required for limit orders');
    }

    const now = new Date();
    if (instrument.option && instrument.option.expiration < etDate(now)) {
      throw new BadRequestException('Option has expired');
    }
    if (instrument.option && dto.side === OrderSide.BUY) await this.assertOptionQuota(userId, now);

    const sessionOpen = this.calendar.isOpen(now);
    let marketFillPrice: Prisma.Decimal | null = null;
    if (dto.type === OrderType.MARKET && sessionOpen) {
      if (instrument.option) {
        marketFillPrice = await this.optionPricer.marketPrice(instrument.symbol, dto.side, now);
      } else {
        const quote = await this.quotes.getQuote(instrument.symbol);
        marketFillPrice = quote?.price ?? null;
      }
    }

    const orderId = await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          userId,
          instrumentId: dto.instrumentId,
          side: dto.side,
          type: dto.type,
          timeInForce: dto.timeInForce,
          quantity,
          limitPrice: limit,
          status: 'NEW',
        },
      });

      if (dto.type === OrderType.MARKET) {
        if (!sessionOpen) {
          await tx.order.update({ where: { id: order.id }, data: { status: 'PENDING' } });
          return order.id;
        }
        if (!marketFillPrice) {
          await this.reject(tx, order.id, 'No market price available');
          return order.id;
        }
        if (dto.side === OrderSide.BUY) {
          const total = this.costs.buyTotal(contract, marketFillPrice, quantity);
          const available = await this.cash.availableWithin(tx, userId, currency);
          if (available.lessThan(total)) {
            await this.reject(tx, order.id, 'Insufficient funds');
            return order.id;
          }
          await this.fills.fillBuy(tx, order, marketFillPrice, contract);
        } else {
          const availableQty = await this.positions.availableWithin(tx, userId, dto.instrumentId);
          if (availableQty.lessThan(quantity)) {
            await this.reject(tx, order.id, 'Insufficient position');
            return order.id;
          }
          await this.fills.fillSell(tx, order, marketFillPrice, contract);
        }
        return order.id;
      }

      if (dto.side === OrderSide.BUY) {
        const blocked = this.costs.buyTotal(contract, limit!, quantity);
        const available = await this.cash.availableWithin(tx, userId, currency);
        if (available.lessThan(blocked)) {
          await this.reject(tx, order.id, 'Insufficient funds');
          return order.id;
        }
        await this.cash.reserve(tx, userId, currency, blocked);
      } else {
        const availableQty = await this.positions.availableWithin(tx, userId, dto.instrumentId);
        if (availableQty.lessThan(quantity)) {
          await this.reject(tx, order.id, 'Insufficient position');
          return order.id;
        }
        await this.positions.reserve(tx, userId, dto.instrumentId, quantity);
      }
      await tx.order.update({ where: { id: order.id }, data: { status: 'PENDING' } });
      return order.id;
    });

    const view = await this.getById(userId, orderId);
    if (view.status === 'REJECTED') {
      this.emitter.emit(ORDER_REJECTED, { orderId, userId });
    }
    if (view.status === 'PENDING') {
      const pending = await this.prisma.order.findUniqueOrThrow({ where: { id: orderId } });
      this.book.add(pending, instrument.symbol, contract);
    }
    return view;
  }

  async cancel(userId: string, orderId: string): Promise<OrderView> {
    const order = await this.prisma.order.findFirst({ where: { id: orderId, userId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    if (order.status !== 'PENDING' && order.status !== 'NEW') {
      throw new BadRequestException('Only pending orders can be cancelled');
    }
    const instrument = await this.instruments.findById(order.instrumentId);
    const currency = instrument.currency;

    try {
      await this.prisma.$transaction(async (tx) => {
        if (order.type === OrderType.LIMIT && order.limitPrice) {
          if (order.side === OrderSide.BUY) {
            const blocked = this.costs.buyTotal(contractOf(instrument), order.limitPrice, order.quantity);
            await this.cash.release(tx, userId, currency, blocked);
          } else {
            await this.positions.release(tx, userId, order.instrumentId, order.quantity);
          }
        }
        await transitionOpenOrder(tx, orderId, { status: 'CANCELLED', cancelledAt: new Date() });
      });
    } catch (error) {
      if (error instanceof OrderNoLongerOpenError) {
        throw new BadRequestException('Only pending orders can be cancelled');
      }
      throw error;
    }
    this.book.remove(orderId);

    return this.getById(userId, orderId);
  }

  async list(userId: string): Promise<OrderView[]> {
    const orders = await this.prisma.order.findMany({
      where: { userId },
      include: { instrument: true },
      orderBy: { createdAt: 'desc' },
    });
    return orders.map(toOrderView);
  }

  async getById(userId: string, orderId: string): Promise<OrderView> {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
      include: { instrument: true },
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    return toOrderView(order);
  }

  private reject(tx: PrismaTx, orderId: string, reason: string): Promise<unknown> {
    return transitionOpenOrder(tx, orderId, { status: 'REJECTED', rejectReason: reason });
  }
}
