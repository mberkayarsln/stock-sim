import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../prisma/prisma.service';
import { InstrumentService } from '../instrument/instrument.service';
import { MarketDataProvider } from '../marketdata/provider/market-data-provider.interface';
import { SymbolId } from '../instrument/domain/symbol-id';
import { PRICE_SNAPSHOT } from './events';
import { SubscriptionManager } from './subscription-manager';

const symbolId = SymbolId.of('XNAS', 'AAPL');

function setup(count = 0) {
  const unsub = jest.fn();
  const provider = {
    subscribe: jest.fn().mockReturnValue(unsub),
  } as unknown as MarketDataProvider;
  const prisma = {
    order: {
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(count),
    },
  } as unknown as PrismaService;
  const instruments = {
    findById: jest.fn().mockResolvedValue({ symbolId }),
  } as unknown as InstrumentService;
  const emitter = { emit: jest.fn() } as unknown as EventEmitter2;
  const mgr = new SubscriptionManager(provider, prisma, instruments, emitter);
  return { mgr, provider, prisma, emitter, unsub };
}

describe('SubscriptionManager', () => {
  it('subscribes once per instrument and dedups', () => {
    const { mgr, provider } = setup();
    mgr.ensure('i1', symbolId);
    mgr.ensure('i1', symbolId);
    expect(provider.subscribe).toHaveBeenCalledTimes(1);
  });

  it('emits price.snapshot when provider pushes a quote', () => {
    const { mgr, provider, emitter } = setup();
    mgr.ensure('i1', symbolId);
    const listener = (provider.subscribe as jest.Mock).mock.calls[0][1];
    const quote = { symbolId, price: {}, at: new Date() };
    listener(quote);
    expect(emitter.emit).toHaveBeenCalledWith(PRICE_SNAPSHOT, {
      instrumentId: 'i1',
      quote,
    });
  });

  it('refresh keeps subscription while open orders remain', async () => {
    const { mgr, unsub } = setup(2);
    mgr.ensure('i1', symbolId);
    await mgr.refresh('i1');
    expect(unsub).not.toHaveBeenCalled();
  });

  it('refresh unsubscribes when no open orders remain', async () => {
    const { mgr, unsub } = setup(0);
    mgr.ensure('i1', symbolId);
    await mgr.refresh('i1');
    expect(unsub).toHaveBeenCalledTimes(1);
  });

  it('resumes subscriptions on module init', async () => {
    const { mgr, provider, prisma } = setup();
    (prisma.order.findMany as jest.Mock).mockResolvedValue([
      { instrumentId: 'i1' },
    ]);
    await mgr.onModuleInit();
    expect(provider.subscribe).toHaveBeenCalledTimes(1);
  });
});
