import { EventEmitter2 } from '@nestjs/event-emitter';
import { Currency, Order } from '@prisma/client';
import { FillExecutor } from './fill-executor';
import { AppConfig } from '../config/app-config';
import { AccountCashService } from '../portfolio/account/account-cash.service';
import { PositionService } from '../portfolio/position/position.service';
import { PrismaTx } from '../common/prisma/transaction';
import { D } from '../common/prisma/decimal';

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
  let tx: { order: { update: jest.Mock }; position: { findUnique: jest.Mock } };
  let executor: FillExecutor;
  let updated: Record<string, unknown> | undefined;

  beforeEach(() => {
    updated = undefined;
    tx = {
      order: { update: jest.fn().mockImplementation(({ data }) => { updated = data; return { ...order(), ...data }; }) },
      position: { findUnique: jest.fn().mockResolvedValue({ avgCost: D('100') }) },
    };
    cash = { debit: jest.fn(), credit: jest.fn(), reserve: jest.fn(), release: jest.fn() } as unknown as jest.Mocked<AccountCashService>;
    positions = { applyBuy: jest.fn(), applySell: jest.fn(), release: jest.fn() } as unknown as jest.Mocked<PositionService>;
    const config = Object.assign(new AppConfig(), { COMMISSION_RATE: 0.0004 });
    executor = new FillExecutor(cash, positions, config, new EventEmitter2());
  });

  it('debits cash with notional + commission on buy', async () => {
    await executor.fillBuy(tx as unknown as PrismaTx, order(), D('120'), Currency.USD);
    expect(cash.debit).toHaveBeenCalledWith(tx, 'u1', Currency.USD, expect.anything());
    const debited = (cash.debit as jest.Mock).mock.calls[0][3];
    expect(debited.toString()).toBe('1200.48');
    expect(positions.applyBuy).toHaveBeenCalled();
    expect(updated?.status).toBe('FILLED');
    expect((updated?.commission as { toString(): string }).toString()).toBe('0.48');
  });

  it('credits net proceeds and records realized PnL on sell', async () => {
    await executor.fillSell(tx as unknown as PrismaTx, order({ side: 'SELL' }), D('120'), Currency.USD);
    const credited = (cash.credit as jest.Mock).mock.calls[0][3];
    expect(credited.toString()).toBe('1199.52');
    expect((updated?.realizedPnl as { toString(): string }).toString()).toBe('199.52');
  });

  it('releases reserved cash before debiting on a limit buy fill', async () => {
    await executor.fillBuy(tx as unknown as PrismaTx, order(), D('110'), Currency.USD, { releaseReservedCash: D('1200') });
    expect(cash.release).toHaveBeenCalledWith(tx, 'u1', Currency.USD, D('1200'));
  });
});
