import { Decimal } from 'decimal.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { OrderSide, OrderType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { InstrumentService } from '../instrument/instrument.service';
import { MarketCalendar } from '../marketdata/calendar/market-calendar.interface';
import { Currency } from '../common/money/currency.enum';
import { MatchingEngine } from './matching-engine';
import { FillExecutor } from './fill-executor';
import { SubscriptionManager } from './subscription-manager';
import { MatchingOrchestrator } from './matching.orchestrator';
import { PriceSnapshotEvent, ORDER_FILLED } from './events';

const pd = (v: string) => new Prisma.Decimal(v);
const T0 = new Date('2026-09-16T14:00:00Z');
const AFTER = new Date('2026-09-16T14:05:00Z');

function setup(opts: { orders?: any[]; sessionOpen?: boolean } = {}) {
  const prisma = {
    order: {
      findMany: jest.fn().mockResolvedValue(opts.orders ?? []),
    },
  } as unknown as PrismaService;

  const engine = new MatchingEngine();

  const executor = {
    execute: jest.fn().mockResolvedValue({
      status: 'FILLED',
      fillPrice: new Decimal('100'),
      commission: new Decimal('1'),
      realizedPnl: null,
    }),
  } as unknown as FillExecutor;

  const calendar = {
    isOpen: jest.fn().mockReturnValue(opts.sessionOpen ?? true),
  } as unknown as MarketCalendar;

  const instruments = {
    findById: jest.fn().mockResolvedValue({
      currency: Currency.USD,
      symbolId: { key: 'XNAS:AAPL' },
    }),
  } as unknown as InstrumentService;

  const emitter = { emit: jest.fn() } as unknown as EventEmitter2;
  const subscriptions = { refresh: jest.fn() } as unknown as SubscriptionManager;

  const orchestrator = new MatchingOrchestrator(
    prisma,
    engine,
    executor,
    calendar,
    instruments,
    emitter,
    subscriptions,
  );
  return { orchestrator, executor, emitter, subscriptions };
}

function marketOrder(): any {
  return {
    id: 'o1',
    userId: 'u1',
    side: OrderSide.BUY,
    type: OrderType.MARKET,
    quantity: pd('10'),
    limitPrice: null,
    createdAt: T0,
  };
}

function event(price: string): PriceSnapshotEvent {
  return {
    instrumentId: 'i1',
    quote: { symbolId: { key: 'XNAS:AAPL' } as any, price: new Decimal(price), at: AFTER },
  };
}

describe('MatchingOrchestrator', () => {
  it('fills a triggered order and emits order.filled', async () => {
    const { orchestrator, executor, emitter } = setup({
      orders: [marketOrder()],
    });

    await orchestrator.onSnapshot(event('100'));

    expect(executor.execute).toHaveBeenCalledTimes(1);
    const ctx = (executor.execute as jest.Mock).mock.calls[0][0];
    expect(ctx.fillPrice.equals(new Decimal('100'))).toBe(true);
    expect(emitter.emit).toHaveBeenCalledWith(ORDER_FILLED, expect.any(Object));
  });

  it('does not fill when session is closed', async () => {
    const { orchestrator, executor } = setup({
      orders: [marketOrder()],
      sessionOpen: false,
    });

    await orchestrator.onSnapshot(event('100'));

    expect(executor.execute).not.toHaveBeenCalled();
  });

  it('does not fill a limit buy above the limit', async () => {
    const { orchestrator, executor } = setup({
      orders: [
        {
          ...marketOrder(),
          type: OrderType.LIMIT,
          limitPrice: pd('90'),
        },
      ],
    });

    await orchestrator.onSnapshot(event('100'));

    expect(executor.execute).not.toHaveBeenCalled();
  });

  it('refreshes subscription when no eligible orders', async () => {
    const { orchestrator, subscriptions } = setup({ orders: [] });
    await orchestrator.onSnapshot(event('100'));
    expect(subscriptions.refresh).toHaveBeenCalledWith('i1');
  });
});
