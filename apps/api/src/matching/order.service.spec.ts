import { Decimal } from 'decimal.js';
import { ConfigService } from '@nestjs/config';
import {
  OrderSide,
  OrderStatus,
  OrderType,
  TimeInForce,
} from '@prisma/client';
import { Prisma } from '@prisma/client';
import { Currency } from '../common/money/currency.enum';
import { PrismaService } from '../prisma/prisma.service';
import { InstrumentService } from '../instrument/instrument.service';
import { AccountCashPort } from '../user/account/account-cash.port';
import { PositionPort } from '../portfolio/position/position.port';
import { SubscriptionManager } from './subscription-manager';
import { OrderService, PlaceOrderCommand } from './order.service';

const pd = (v: string) => new Prisma.Decimal(v);

function setup(opts: { available?: string; sellable?: string } = {}) {
  const orderRows: any[] = [];
  const tx = {
    order: {
      create: jest.fn((args: any) => {
        const row = { id: 'o1', status: OrderStatus.NEW, ...args.data };
        orderRows.push(row);
        return Promise.resolve(row);
      }),
      update: jest.fn((args: any) =>
        Promise.resolve({
          id: args.where.id,
          instrumentId: 'i1',
          userId: 'u1',
          type: OrderType.LIMIT,
          side: OrderSide.BUY,
          quantity: pd('10'),
          limitPrice: pd('100'),
          ...args.data,
        }),
      ),
      findUnique: jest.fn(),
    },
    instrument: { findUnique: jest.fn().mockResolvedValue({ currency: 'USD' }) },
  };
  const prisma = {
    $transaction: jest.fn((cb: any) => cb(tx)),
    order: { findMany: jest.fn().mockResolvedValue([]) },
  } as unknown as PrismaService;

  const instruments = {
    findById: jest.fn().mockResolvedValue({
      currency: Currency.USD,
      symbolId: { key: 'XNAS:AAPL' },
    }),
  } as unknown as InstrumentService;

  const cash = {
    availableCash: jest
      .fn()
      .mockResolvedValue(new Decimal(opts.available ?? '1000000')),
    block: jest.fn(),
    release: jest.fn(),
    debit: jest.fn(),
    credit: jest.fn(),
  } as unknown as AccountCashPort;

  const positions = {
    availableToSell: jest
      .fn()
      .mockResolvedValue(new Decimal(opts.sellable ?? '1000000')),
    reserve: jest.fn(),
    release: jest.fn(),
  } as unknown as PositionPort;

  const subscriptions = {
    ensure: jest.fn(),
    refresh: jest.fn(),
  } as unknown as SubscriptionManager;

  const config = { getOrThrow: () => 0.001 } as unknown as ConfigService;

  const service = new OrderService(
    prisma,
    instruments,
    cash,
    positions,
    subscriptions,
    config,
  );
  return { service, tx, prisma, instruments, cash, positions, subscriptions };
}

function cmd(over: Partial<PlaceOrderCommand>): PlaceOrderCommand {
  return {
    userId: 'u1',
    instrumentId: 'i1',
    side: OrderSide.BUY,
    type: OrderType.MARKET,
    timeInForce: TimeInForce.DAY,
    quantity: '10',
    ...over,
  };
}

describe('OrderService.place', () => {
  it('rejects unknown instrument', async () => {
    const { service, instruments } = setup();
    (instruments.findById as jest.Mock).mockResolvedValue(null);
    await expect(service.place(cmd({}))).rejects.toThrow('Instrument not found');
  });

  it('rejects non-positive quantity', async () => {
    const { service } = setup();
    await expect(service.place(cmd({ quantity: '0' }))).rejects.toThrow(
      'Quantity must be positive',
    );
  });

  it('rejects limit order without price', async () => {
    const { service } = setup();
    await expect(
      service.place(cmd({ type: OrderType.LIMIT, limitPrice: null })),
    ).rejects.toThrow('requires a limit price');
  });

  it('places market order as PENDING and subscribes', async () => {
    const { service, cash, positions, subscriptions } = setup();
    const order = await service.place(cmd({ type: OrderType.MARKET }));
    expect(order.status).toBe(OrderStatus.PENDING);
    expect(cash.block).not.toHaveBeenCalled();
    expect(positions.reserve).not.toHaveBeenCalled();
    expect(subscriptions.ensure).toHaveBeenCalledTimes(1);
  });

  it('blocks cash for a limit buy with sufficient funds', async () => {
    const { service, cash, subscriptions } = setup({ available: '5000' });
    const order = await service.place(
      cmd({ type: OrderType.LIMIT, side: OrderSide.BUY, limitPrice: '100' }),
    );
    expect(order.status).toBe(OrderStatus.PENDING);
    const blocked = (cash.block as jest.Mock).mock.calls[0][3] as Decimal;
    expect(blocked.equals(new Decimal('1001'))).toBe(true);
    expect(subscriptions.ensure).toHaveBeenCalledTimes(1);
  });

  it('rejects a limit buy with insufficient funds, no block, no subscribe', async () => {
    const { service, cash, subscriptions } = setup({ available: '500' });
    const order = await service.place(
      cmd({ type: OrderType.LIMIT, side: OrderSide.BUY, limitPrice: '100' }),
    );
    expect(order.status).toBe(OrderStatus.REJECTED);
    expect(cash.block).not.toHaveBeenCalled();
    expect(subscriptions.ensure).not.toHaveBeenCalled();
  });

  it('reserves position for a limit sell with enough shares', async () => {
    const { service, positions } = setup({ sellable: '50' });
    const order = await service.place(
      cmd({ type: OrderType.LIMIT, side: OrderSide.SELL, limitPrice: '100' }),
    );
    expect(order.status).toBe(OrderStatus.PENDING);
    expect(positions.reserve).toHaveBeenCalledTimes(1);
  });

  it('rejects a limit sell without enough shares', async () => {
    const { service, positions } = setup({ sellable: '5' });
    const order = await service.place(
      cmd({ type: OrderType.LIMIT, side: OrderSide.SELL, limitPrice: '100' }),
    );
    expect(order.status).toBe(OrderStatus.REJECTED);
    expect(positions.reserve).not.toHaveBeenCalled();
  });
});

describe('OrderService.cancel', () => {
  it('releases position reservation and cancels a pending limit sell', async () => {
    const { service, tx, positions, subscriptions } = setup();
    (tx.order.findUnique as jest.Mock).mockResolvedValue({
      id: 'o1',
      userId: 'u1',
      instrumentId: 'i1',
      status: OrderStatus.PENDING,
      type: OrderType.LIMIT,
      side: OrderSide.SELL,
      quantity: pd('10'),
      limitPrice: pd('100'),
    });

    const order = await service.cancel('u1', 'o1');

    expect(order.status).toBe(OrderStatus.CANCELLED);
    expect(positions.release).toHaveBeenCalledTimes(1);
    expect(subscriptions.refresh).toHaveBeenCalledWith('i1');
  });

  it('forbids cancelling another user order', async () => {
    const { service, tx } = setup();
    (tx.order.findUnique as jest.Mock).mockResolvedValue({
      id: 'o1',
      userId: 'someone-else',
      status: OrderStatus.PENDING,
    });
    await expect(service.cancel('u1', 'o1')).rejects.toThrow('Not your order');
  });

  it('rejects cancelling a non-pending order', async () => {
    const { service, tx } = setup();
    (tx.order.findUnique as jest.Mock).mockResolvedValue({
      id: 'o1',
      userId: 'u1',
      status: OrderStatus.FILLED,
    });
    await expect(service.cancel('u1', 'o1')).rejects.toThrow(
      'Only pending orders',
    );
  });
});
