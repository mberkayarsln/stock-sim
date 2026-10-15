import { EventEmitter2 } from '@nestjs/event-emitter';
import { Currency, Order } from '@prisma/client';
import { FillExecutor } from './fill-executor';
import { AppConfig } from '../config/app-config';
import { AccountCashService } from '../portfolio/account/account-cash.service';
import { PositionService } from '../portfolio/position/position.service';
import { PrismaTx } from '../common/prisma/transaction';
import { D } from '../common/prisma/decimal';
import { OrderNoLongerOpenError } from './order-transition';
import { TradeCosts } from './trade-costs';
import { Contract } from './contract';

const SHARES: Contract = { type: 'STOCK', currency: Currency.USD, multiplier: 1 };
const OPTIONS: Contract = { type: 'OPTION', currency: Currency.USD, multiplier: 100 };

function order(overrides: Partial<Order> = {}): Order {
  return {
    id: 'o1',
    userId: 'u1',
    instrumentId: 'i1',
    side: 'BUY',
    type: 'MARKET',
    timeInForce: 'DAY',
    quantity: D('10'),
    limitPrice: null,
    status: 'NEW',
    filledPrice: null,
    filledQuantity: null,
    commission: null,
    realizedPnl: null,
    rejectReason: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    filledAt: null,
    cancelledAt: null,
    ...overrides,
  } as Order;
}

describe('FillExecutor', () => {
  let cash: jest.Mocked<AccountCashService>;
  let positions: jest.Mocked<PositionService>;
  let tx: { order: { updateMany: jest.Mock; findUniqueOrThrow: jest.Mock }; position: { findUnique: jest.Mock } };
  let emitter: EventEmitter2;
  let executor: FillExecutor;
  let updated: Record<string, unknown> | undefined;

  beforeEach(() => {
    updated = undefined;
    tx = {
      order: {
        updateMany: jest.fn().mockImplementation(({ data }) => { updated = data; return { count: 1 }; }),
        findUniqueOrThrow: jest.fn().mockImplementation(() => ({ ...order(), ...updated })),
      },
      position: { findUnique: jest.fn().mockResolvedValue({ avgCost: D('100') }) },
    };
    cash = { debit: jest.fn(), credit: jest.fn(), reserve: jest.fn(), release: jest.fn() } as unknown as jest.Mocked<AccountCashService>;
    positions = { applyBuy: jest.fn(), applySell: jest.fn(), release: jest.fn() } as unknown as jest.Mocked<PositionService>;
    const config = Object.assign(new AppConfig(), { COMMISSION_RATE: 0.0004, OPTION_COMMISSION_PER_CONTRACT: 0.65 });
    emitter = new EventEmitter2();
    executor = new FillExecutor(cash, positions, new TradeCosts(config), emitter);
  });

  it('debits cash with notional + commission on buy', async () => {
    await executor.fillBuy(tx as unknown as PrismaTx, order(), D('120'), SHARES);
    expect(cash.debit).toHaveBeenCalledWith(tx, 'u1', Currency.USD, expect.anything());
    const debited = (cash.debit as jest.Mock).mock.calls[0][3];
    expect(debited.toString()).toBe('1200.48');
    expect(positions.applyBuy).toHaveBeenCalled();
    expect(updated?.status).toBe('FILLED');
    expect((updated?.commission as { toString(): string }).toString()).toBe('0.48');
  });

  it('credits net proceeds and records realized PnL on sell', async () => {
    await executor.fillSell(tx as unknown as PrismaTx, order({ side: 'SELL' }), D('120'), SHARES);
    const credited = (cash.credit as jest.Mock).mock.calls[0][3];
    expect(credited.toString()).toBe('1199.52');
    expect((updated?.realizedPnl as { toString(): string }).toString()).toBe('199.52');
  });

  it('releases reserved cash before debiting on a limit buy fill', async () => {
    await executor.fillBuy(tx as unknown as PrismaTx, order(), D('110'), SHARES, { releaseReservedCash: D('1200') });
    expect(cash.release).toHaveBeenCalledWith(tx, 'u1', Currency.USD, D('1200'));
  });

  it('scales option amounts by the multiplier and charges a fee per contract', async () => {
    await executor.fillBuy(tx as unknown as PrismaTx, order({ quantity: D('2') }), D('3.5'), OPTIONS);
    expect((cash.debit as jest.Mock).mock.calls[0][3].toString()).toBe('701.3');
    expect(positions.applyBuy).toHaveBeenCalledWith(tx, 'u1', 'i1', D('2'), D('3.5'));

    tx.position.findUnique.mockResolvedValueOnce({ avgCost: D('3.5') });
    await executor.fillSell(tx as unknown as PrismaTx, order({ side: 'SELL', quantity: D('2') }), D('5'), OPTIONS);
    expect((cash.credit as jest.Mock).mock.calls[0][3].toString()).toBe('998.7');
    expect((updated?.realizedPnl as { toString(): string }).toString()).toBe('298.7');
  });

  it('settles an expiring option without a fee and flags the fill as a settlement', async () => {
    const filled = jest.fn();
    emitter.on('order.filled', filled);
    tx.position.findUnique.mockResolvedValueOnce({ avgCost: D('3.5') });
    await executor.fillSell(tx as unknown as PrismaTx, order({ side: 'SELL', quantity: D('2') }), D('12.5'), OPTIONS, { settlement: true });
    expect((cash.credit as jest.Mock).mock.calls[0][3].toString()).toBe('2500');
    expect((updated?.commission as { toString(): string }).toString()).toBe('0');
    expect((updated?.realizedPnl as { toString(): string }).toString()).toBe('1800');
    expect(filled).toHaveBeenCalledWith({ orderId: 'o1', userId: 'u1', settlement: true });
  });

  it('only fills an order that is still open', async () => {
    tx.order.updateMany.mockResolvedValueOnce({ count: 0 });
    const filled = jest.fn();
    emitter.on('order.filled', filled);
    await expect(executor.fillBuy(tx as unknown as PrismaTx, order({ status: 'PENDING' }), D('120'), SHARES)).rejects.toBeInstanceOf(
      OrderNoLongerOpenError,
    );
    expect(tx.order.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'o1', status: { in: ['NEW', 'PENDING'] } } }));
    expect(filled).not.toHaveBeenCalled();
  });
});
