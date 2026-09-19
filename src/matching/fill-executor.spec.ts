import { Decimal } from 'decimal.js';
import { OrderSide, OrderStatus, OrderType } from '@prisma/client';
import { ConfigService } from '@nestjs/config';
import { Currency } from '../common/money/currency.enum';
import { PrismaService } from '../prisma/prisma.service';
import { AccountCashPort } from '../user/account/account-cash.port';
import { PositionPort } from '../portfolio/position/position.port';
import { FillContext, FillExecutor } from './fill-executor';

function build(overrides: {
  available?: string;
  sellable?: string;
  realized?: string;
}) {
  const orderUpdate = jest.fn().mockResolvedValue({});
  const tx = { order: { update: orderUpdate } };
  const prisma = {
    $transaction: jest.fn((cb: any) => cb(tx)),
  } as unknown as PrismaService;

  const cash = {
    availableCash: jest
      .fn()
      .mockResolvedValue(new Decimal(overrides.available ?? '1000000')),
    block: jest.fn(),
    release: jest.fn(),
    debit: jest.fn(),
    credit: jest.fn(),
  } as unknown as AccountCashPort;

  const positions = {
    get: jest.fn(),
    availableToSell: jest
      .fn()
      .mockResolvedValue(new Decimal(overrides.sellable ?? '1000000')),
    reserve: jest.fn(),
    release: jest.fn(),
    applyBuy: jest.fn(),
    applySell: jest
      .fn()
      .mockResolvedValue(new Decimal(overrides.realized ?? '0')),
  } as unknown as PositionPort;

  const config = {
    getOrThrow: () => 0.001,
  } as unknown as ConfigService;

  const executor = new FillExecutor(prisma, cash, positions, config);
  return { executor, prisma, cash, positions, orderUpdate };
}

function ctx(over: Partial<FillContext>): FillContext {
  return {
    orderId: 'o1',
    userId: 'u1',
    instrumentId: 'i1',
    side: OrderSide.BUY,
    type: OrderType.MARKET,
    quantity: new Decimal('10'),
    limitPrice: null,
    currency: Currency.USD,
    fillPrice: new Decimal('100'),
    ...over,
  };
}

describe('FillExecutor', () => {
  it('runs the whole fill inside a single transaction', async () => {
    const { executor, prisma } = build({});
    await executor.execute(ctx({}));
    expect((prisma as any).$transaction).toHaveBeenCalledTimes(1);
  });

  describe('market buy', () => {
    it('debits cost (notional + commission) and updates position', async () => {
      const { executor, cash, positions, orderUpdate } = build({
        available: '5000',
      });

      const result = await executor.execute(ctx({}));

      expect(result.status).toBe('FILLED');
      const debitAmount = (cash.debit as jest.Mock).mock.calls[0][3] as Decimal;
      expect(debitAmount.equals(new Decimal('1001'))).toBe(true);
      expect(positions.applyBuy).toHaveBeenCalledTimes(1);
      expect(orderUpdate.mock.calls[0][0].data.status).toBe(
        OrderStatus.FILLED,
      );
    });

    it('rejects when funds are insufficient, no debit or position write', async () => {
      const { executor, cash, positions, orderUpdate } = build({
        available: '500',
      });

      const result = await executor.execute(ctx({}));

      expect(result.status).toBe('REJECTED');
      expect(cash.debit).not.toHaveBeenCalled();
      expect(positions.applyBuy).not.toHaveBeenCalled();
      expect(orderUpdate.mock.calls[0][0].data.status).toBe(
        OrderStatus.REJECTED,
      );
    });
  });

  describe('limit buy', () => {
    it('debits actual cost and releases the placement reservation', async () => {
      const { executor, cash } = build({ available: '5000' });

      await executor.execute(
        ctx({ type: OrderType.LIMIT, limitPrice: new Decimal('110') }),
      );

      const debit = (cash.debit as jest.Mock).mock.calls[0][3] as Decimal;
      const release = (cash.release as jest.Mock).mock.calls[0][3] as Decimal;
      expect(debit.equals(new Decimal('1001'))).toBe(true);
      expect(release.equals(new Decimal('1101.1'))).toBe(true);
    });
  });

  describe('market sell', () => {
    it('applies sell, credits proceeds, records realized pnl', async () => {
      const { executor, cash, positions, orderUpdate } = build({
        sellable: '20',
        realized: '150',
      });

      const result = await executor.execute(
        ctx({ side: OrderSide.SELL }),
      );

      expect(result.status).toBe('FILLED');
      const credit = (cash.credit as jest.Mock).mock.calls[0][3] as Decimal;
      expect(credit.equals(new Decimal('999'))).toBe(true);
      expect(positions.applySell).toHaveBeenCalledTimes(1);
      expect(
        (orderUpdate.mock.calls[0][0].data.realizedPnl as any).toString(),
      ).toBe('150');
    });

    it('rejects when position is insufficient', async () => {
      const { executor, cash, positions } = build({ sellable: '5' });

      const result = await executor.execute(
        ctx({ side: OrderSide.SELL }),
      );

      expect(result.status).toBe('REJECTED');
      expect(positions.applySell).not.toHaveBeenCalled();
      expect(cash.credit).not.toHaveBeenCalled();
    });
  });

  describe('limit sell', () => {
    it('sells from reserved position', async () => {
      const { executor, positions } = build({ realized: '0' });

      await executor.execute(
        ctx({
          side: OrderSide.SELL,
          type: OrderType.LIMIT,
          limitPrice: new Decimal('90'),
        }),
      );

      const fromReserved = (positions.applySell as jest.Mock).mock
        .calls[0][6];
      expect(fromReserved).toBe(true);
    });
  });
});
