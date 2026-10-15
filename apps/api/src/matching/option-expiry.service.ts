import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Cron } from '@nestjs/schedule';
import { Instrument, OptionType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { MarketQuoteService } from '../marketdata/market-quote.service';
import { etDate } from '../common/time/et-date';
import { contractOf } from './contract';
import { FillExecutor } from './fill-executor';
import { MatchingOrchestrator } from './matching.orchestrator';
import { PendingOrderBook } from './pending-order-book';
import { OPTION_EXPIRED, ORDER_EXPIRED } from './events';
import { OrderNoLongerOpenError } from './order-transition';

const ZERO = new Prisma.Decimal(0);

export function intrinsicValue(type: OptionType, strike: Prisma.Decimal, underlying: Prisma.Decimal): Prisma.Decimal {
  const value = type === OptionType.CALL ? underlying.minus(strike) : strike.minus(underlying);
  return value.greaterThan(0) ? value : ZERO;
}

@Injectable()
export class OptionExpiryService {
  private readonly logger = new Logger(OptionExpiryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stocks: MarketQuoteService,
    private readonly fills: FillExecutor,
    private readonly orchestrator: MatchingOrchestrator,
    private readonly book: PendingOrderBook,
    private readonly emitter: EventEmitter2,
  ) {}

  @Cron('2 16 * * 1-5', { timeZone: 'America/New_York' })
  async scheduled(): Promise<void> {
    try {
      await this.settle(new Date());
    } catch (error) {
      this.logger.warn(`Option expiry failed: ${String(error)}`);
    }
  }

  async settle(now: Date): Promise<void> {
    const expiredBy = new Date(`${etDate(now)}T00:00:00Z`);
    await this.cancelOrders(expiredBy);

    const positions = await this.prisma.position.findMany({
      where: { quantity: { gt: 0 }, instrument: { type: 'OPTION', expiration: { lte: expiredBy } } },
      include: { instrument: true },
    });
    const prices = new Map<string, Prisma.Decimal | null>();
    for (const underlying of new Set(positions.map((p) => p.instrument.underlyingSymbol!))) {
      prices.set(underlying, (await this.stocks.getQuote(underlying))?.price ?? null);
    }

    let settled = 0;
    for (const position of positions) {
      const underlyingPrice = prices.get(position.instrument.underlyingSymbol!);
      if (!underlyingPrice) {
        this.logger.warn(`No underlying price for ${position.instrument.symbol}; retrying next run`);
        continue;
      }
      const payout = intrinsicValue(position.instrument.optionType!, position.instrument.strike!, underlyingPrice);
      const orderId = await this.settlePosition(position.userId, position.instrument, position.quantity, payout);
      this.emitter.emit(OPTION_EXPIRED, { orderId, userId: position.userId });
      settled += 1;
    }
    if (settled > 0) this.logger.log(`Settled ${settled} expired option positions`);
  }

  private async cancelOrders(expiredBy: Date): Promise<void> {
    const orders = await this.prisma.order.findMany({
      where: { status: 'PENDING', instrument: { type: 'OPTION', expiration: { lte: expiredBy } } },
      include: { instrument: true },
    });
    for (const order of orders) {
      try {
        await this.prisma.$transaction((tx) => this.orchestrator.cancelWithReserves(tx, order, contractOf(order.instrument)));
      } catch (error) {
        if (!(error instanceof OrderNoLongerOpenError)) throw error;
      }
      this.book.remove(order.id);
      this.emitter.emit(ORDER_EXPIRED, { orderId: order.id, userId: order.userId });
    }
  }

  private settlePosition(userId: string, instrument: Instrument, quantity: Prisma.Decimal, payout: Prisma.Decimal): Promise<string> {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: { userId, instrumentId: instrument.id, side: 'SELL', type: 'MARKET', timeInForce: 'DAY', quantity, status: 'NEW' },
      });
      await this.fills.fillSell(tx, order, payout, contractOf(instrument), { settlement: true });
      return order.id;
    });
  }
}
