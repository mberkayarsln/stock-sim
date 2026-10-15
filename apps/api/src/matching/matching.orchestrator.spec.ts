import { EventEmitter2 } from '@nestjs/event-emitter';
import { Currency, Order, Prisma } from '@prisma/client';
import { D } from '../common/prisma/decimal';
import { AppConfig } from '../config/app-config';
import { PrismaService } from '../prisma/prisma.service';
import { AccountCashService } from '../portfolio/account/account-cash.service';
import { PositionService } from '../portfolio/position/position.service';
import { MarketCalendar } from './calendar/market-calendar';
import { FillExecutor } from './fill-executor';
import { TradeCosts } from './trade-costs';
import { MatchingOrchestrator } from './matching.orchestrator';
import { ORDER_FILLED } from './events';
import { PendingOrderBook } from './pending-order-book';
import { MarketSubscriptions } from '../marketdata/market-subscriptions.service';

interface Staged {
  status?: string;
  debits: Prisma.Decimal[];
}

function fakeDatabase(order: Order) {
  const db = { status: order.status as string, debits: [] as Prisma.Decimal[], lock: null as Promise<void> | null };

  const $transaction = async <T>(work: (tx: unknown) => Promise<T>): Promise<T> => {
    const staged: Staged = { debits: [] };
    let unlock: (() => void) | undefined;
    const tx = {
      staged,
      order: {
        findUnique: async () => ({ ...order, status: db.status }),
        updateMany: async ({ data }: { data: { status: string } }) => {
          while (db.lock) await db.lock;
          if (db.status !== 'NEW' && db.status !== 'PENDING') return { count: 0 };
          db.lock = new Promise((resolve) => (unlock = resolve));
          staged.status = data.status;
          return { count: 1 };
        },
        findUniqueOrThrow: async () => ({ ...order, status: staged.status ?? db.status }),
      },
      position: { findUnique: async () => null },
    };
    try {
      const result = await work(tx);
      if (staged.status) db.status = staged.status;
      db.debits.push(...staged.debits);
      return result;
    } finally {
      if (unlock) {
        db.lock = null;
        unlock();
      }
    }
  };

  const prisma = { $transaction: jest.fn($transaction) };
  return { db, prisma };
}

function pendingLimitBuy(): Order {
  return {
    id: 'o1',
    userId: 'u1',
    instrumentId: 'i1',
    side: 'BUY',
    type: 'LIMIT',
    timeInForce: 'GTC',
    quantity: D('10'),
    limitPrice: D('100'),
    status: 'PENDING',
    createdAt: new Date('2026-10-01T14:00:00Z'),
  } as Order;
}

function setup(order: Order) {
  const { db, prisma } = fakeDatabase(order);
  const stage = (tx: { staged: Staged }, amount: Prisma.Decimal) => tx.staged.debits.push(amount);
  const cash = { debit: jest.fn(async (tx, _u, _c, amount) => stage(tx, amount)), release: jest.fn() } as unknown as AccountCashService;
  const positions = { applyBuy: jest.fn() } as unknown as PositionService;
  const config = Object.assign(new AppConfig(), { COMMISSION_RATE: 0.0004 });
  const emitter = new EventEmitter2();
  const filled = jest.fn();
  emitter.on(ORDER_FILLED, filled);
  const calendar = { isOpen: () => true } as unknown as MarketCalendar;
  const subscriptions = { hold: jest.fn(), release: jest.fn() };
  const book = new PendingOrderBook(prisma as unknown as PrismaService, subscriptions as unknown as MarketSubscriptions);
  book.add(order, 'abc', { type: 'STOCK', currency: Currency.USD, multiplier: 1 });
  const costs = new TradeCosts(config);
  const fills = new FillExecutor(cash, positions, costs, emitter);
  const orchestrator = new MatchingOrchestrator(prisma as unknown as PrismaService, calendar, fills, cash, positions, emitter, book, costs);
  return { db, prisma, filled, subscriptions, book, orchestrator };
}

const at = new Date('2026-10-01T14:05:00Z');

describe('MatchingOrchestrator', () => {
  it('fills a pending order once when two ticks arrive at the same time', async () => {
    const { db, filled, subscriptions, orchestrator } = setup(pendingLimitBuy());

    await Promise.all([
      orchestrator.onTick({ symbol: 'ABC', price: D('99'), at }),
      orchestrator.onTick({ symbol: 'ABC', price: D('98'), at }),
    ]);

    expect(db.status).toBe('FILLED');
    expect(db.debits).toHaveLength(1);
    expect(filled).toHaveBeenCalledTimes(1);
    expect(subscriptions.release).toHaveBeenCalledWith('ABC');
  });

  it('does not touch the database when the limit is not reached', async () => {
    const { prisma, orchestrator } = setup(pendingLimitBuy());

    await orchestrator.onTick({ symbol: 'ABC', price: D('101'), at });
    await orchestrator.onTick({ symbol: 'XYZ', price: D('50'), at });

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('subscribes to a symbol while it has pending orders', () => {
    const { subscriptions, book } = setup(pendingLimitBuy());
    expect(subscriptions.hold).toHaveBeenCalledWith('ABC');

    book.add({ ...pendingLimitBuy(), id: 'o2' }, 'ABC', { type: 'STOCK', currency: Currency.USD, multiplier: 1 });
    book.remove('o1');
    expect(subscriptions.release).not.toHaveBeenCalled();
    book.remove('o2');
    expect(subscriptions.hold).toHaveBeenCalledTimes(1);
    expect(subscriptions.release).toHaveBeenCalledWith('ABC');
  });

  it('drops the pending orders of a deleted user', () => {
    const { subscriptions, book } = setup(pendingLimitBuy());
    book.add({ ...pendingLimitBuy(), id: 'o2', userId: 'u2' }, 'XYZ', { type: 'STOCK', currency: Currency.USD, multiplier: 1 });

    book.removeUser({ userId: 'u1' });

    expect(book.forSymbol('ABC')).toHaveLength(0);
    expect(book.forSymbol('XYZ')).toHaveLength(1);
    expect(subscriptions.release).toHaveBeenCalledWith('ABC');
  });
});
