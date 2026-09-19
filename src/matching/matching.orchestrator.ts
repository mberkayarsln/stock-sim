import { Inject, Injectable, Logger } from '@nestjs/common';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { OrderStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { toDecimal } from '../common/prisma/decimal';
import { InstrumentService } from '../instrument/instrument.service';
import {
  MARKET_CALENDAR,
  MarketCalendar,
} from '../marketdata/calendar/market-calendar.interface';
import { MatchingEngine } from './matching-engine';
import { FillExecutor } from './fill-executor';
import { SubscriptionManager } from './subscription-manager';
import {
  ORDER_FILLED,
  PRICE_SNAPSHOT,
  OrderFilledEvent,
  PriceSnapshotEvent,
} from './events';

@Injectable()
export class MatchingOrchestrator {
  private readonly logger = new Logger(MatchingOrchestrator.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly engine: MatchingEngine,
    private readonly executor: FillExecutor,
    @Inject(MARKET_CALENDAR) private readonly calendar: MarketCalendar,
    private readonly instruments: InstrumentService,
    private readonly emitter: EventEmitter2,
    private readonly subscriptions: SubscriptionManager,
  ) {}

  @OnEvent(PRICE_SNAPSHOT)
  async onSnapshot(event: PriceSnapshotEvent): Promise<void> {
    const { instrumentId, quote } = event;
    const orders = await this.prisma.order.findMany({
      where: {
        instrumentId,
        status: OrderStatus.PENDING,
        createdAt: { lt: quote.at },
      },
      orderBy: { createdAt: 'asc' },
    });

    if (orders.length === 0) {
      await this.subscriptions.refresh(instrumentId);
      return;
    }

    const instrument = await this.instruments.findById(instrumentId);
    if (!instrument) {
      return;
    }
    const sessionOpen = this.calendar.isOpen(quote.at);

    for (const order of orders) {
      const decision = this.engine.decide(
        {
          side: order.side,
          type: order.type,
          limitPrice: order.limitPrice ? toDecimal(order.limitPrice) : null,
          createdAt: order.createdAt,
        },
        { price: quote.price, at: quote.at },
        sessionOpen,
      );
      if (!decision.shouldFill || !decision.fillPrice) {
        continue;
      }

      const result = await this.executor.execute({
        orderId: order.id,
        userId: order.userId,
        instrumentId,
        side: order.side,
        type: order.type,
        quantity: toDecimal(order.quantity),
        limitPrice: order.limitPrice ? toDecimal(order.limitPrice) : null,
        currency: instrument.currency,
        fillPrice: decision.fillPrice,
      });

      if (result.status === 'FILLED') {
        const filled: OrderFilledEvent = {
          orderId: order.id,
          userId: order.userId,
          instrumentId,
          side: order.side,
          fillPrice: result.fillPrice.toString(),
          quantity: toDecimal(order.quantity).toString(),
          commission: result.commission.toString(),
          realizedPnl: result.realizedPnl
            ? result.realizedPnl.toString()
            : null,
        };
        this.emitter.emit(ORDER_FILLED, filled);
      } else {
        this.logger.warn(`Order ${order.id} rejected: ${result.reason}`);
      }
    }

    await this.subscriptions.refresh(instrumentId);
  }
}
