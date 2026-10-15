import { EventEmitter2 } from '@nestjs/event-emitter';
import { OptionType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { MarketQuoteService } from '../marketdata/market-quote.service';
import { FillExecutor } from './fill-executor';
import { MatchingOrchestrator } from './matching.orchestrator';
import { PendingOrderBook } from './pending-order-book';
import { OptionExpiryService, intrinsicValue } from './option-expiry.service';
import { OPTION_EXPIRED, ORDER_EXPIRED } from './events';

const D = (v: string) => new Prisma.Decimal(v);

const instrument = (symbol: string, type: OptionType, strike: string) => ({
  id: symbol,
  symbol,
  type: 'OPTION',
  currency: 'USD',
  multiplier: 100,
  underlyingSymbol: 'AAPL',
  expiration: new Date('2026-10-16T00:00:00Z'),
  strike: D(strike),
  optionType: type,
});

describe('intrinsicValue', () => {
  it('pays calls above the strike and puts below it, never negative', () => {
    expect(intrinsicValue(OptionType.CALL, D('400'), D('412.5')).toString()).toBe('12.5');
    expect(intrinsicValue(OptionType.CALL, D('400'), D('390')).toString()).toBe('0');
    expect(intrinsicValue(OptionType.PUT, D('400'), D('390')).toString()).toBe('10');
    expect(intrinsicValue(OptionType.PUT, D('400'), D('405')).toString()).toBe('0');
  });
});

describe('OptionExpiryService', () => {
  it('cancels open orders on expired contracts and settles positions at intrinsic value without a fee', async () => {
    const pendingSell = { id: 'p1', userId: 'u1', instrument: instrument('AAPL261016C00400000', OptionType.CALL, '400') };
    const tx = { order: { create: jest.fn().mockImplementation(({ data }) => ({ id: `s-${data.instrumentId}`, ...data })) } };
    const prisma = {
      order: { findMany: jest.fn().mockResolvedValue([pendingSell]) },
      position: {
        findMany: jest.fn().mockResolvedValue([
          { userId: 'u1', quantity: D('2'), instrument: instrument('AAPL261016C00400000', OptionType.CALL, '400') },
          { userId: 'u2', quantity: D('1'), instrument: instrument('AAPL261016P00400000', OptionType.PUT, '400') },
        ]),
      },
      $transaction: jest.fn().mockImplementation((fn: (t: unknown) => unknown) => fn(tx)),
    };
    const stocks = { getQuote: jest.fn().mockResolvedValue({ symbol: 'AAPL', price: D('412.5'), at: new Date() }) };
    const fills = { fillSell: jest.fn() };
    const orchestrator = { cancelWithReserves: jest.fn() };
    const book = { remove: jest.fn() };
    const emitter = new EventEmitter2();
    const expired = jest.fn();
    const settledEvents = jest.fn();
    emitter.on(ORDER_EXPIRED, expired);
    emitter.on(OPTION_EXPIRED, settledEvents);

    const service = new OptionExpiryService(
      prisma as unknown as PrismaService,
      stocks as unknown as MarketQuoteService,
      fills as unknown as FillExecutor,
      orchestrator as unknown as MatchingOrchestrator,
      book as unknown as PendingOrderBook,
      emitter,
    );
    await service.settle(new Date('2026-10-16T20:02:00Z'));

    expect(orchestrator.cancelWithReserves).toHaveBeenCalledTimes(1);
    expect(book.remove).toHaveBeenCalledWith('p1');
    expect(expired).toHaveBeenCalledWith({ orderId: 'p1', userId: 'u1' });

    expect(fills.fillSell).toHaveBeenCalledTimes(2);
    const [callFill, putFill] = fills.fillSell.mock.calls;
    expect(callFill[1]).toMatchObject({ userId: 'u1', side: 'SELL', quantity: D('2') });
    expect(callFill[2].toString()).toBe('12.5');
    expect(callFill[3]).toEqual({ type: 'OPTION', currency: 'USD', multiplier: 100 });
    expect(callFill[4]).toEqual({ settlement: true });
    expect(putFill[2].toString()).toBe('0');
    expect(settledEvents).toHaveBeenCalledTimes(2);
    expect(prisma.position.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { quantity: { gt: 0 }, instrument: { type: 'OPTION', expiration: { lte: new Date('2026-10-16T00:00:00Z') } } } }),
    );
  });

  it('keeps a position for the next run when the underlying has no price', async () => {
    const prisma = {
      order: { findMany: jest.fn().mockResolvedValue([]) },
      position: { findMany: jest.fn().mockResolvedValue([{ userId: 'u1', quantity: D('1'), instrument: instrument('AAPL261016C00400000', OptionType.CALL, '400') }]) },
      $transaction: jest.fn(),
    };
    const fills = { fillSell: jest.fn() };
    const service = new OptionExpiryService(
      prisma as unknown as PrismaService,
      { getQuote: jest.fn().mockResolvedValue(null) } as unknown as MarketQuoteService,
      fills as unknown as FillExecutor,
      {} as MatchingOrchestrator,
      {} as PendingOrderBook,
      new EventEmitter2(),
    );
    await service.settle(new Date('2026-10-16T20:02:00Z'));
    expect(fills.fillSell).not.toHaveBeenCalled();
  });
});
