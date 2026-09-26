import { Decimal } from 'decimal.js';
import { PrismaService } from '../prisma/prisma.service';
import { InstrumentService } from '../instrument/instrument.service';
import { MarketQuoteService } from '../marketdata/quote/market-quote.service';
import { WatchlistService } from './watchlist.service';

const appleRow = {
  id: 'i1',
  exchange: 'XNAS',
  symbol: 'AAPL',
  name: 'Apple',
  type: 'STOCK',
  currency: 'USD',
};

const appleQuote = {
  price: new Decimal('231.27'),
  at: new Date('2026-09-16T13:45:00Z'),
  change: new Decimal('11.27'),
  changePercent: new Decimal('5.1227'),
};

function setup(opts: { items?: any[] } = {}) {
  const prisma = {
    watchlistItem: {
      findMany: jest.fn().mockResolvedValue(opts.items ?? []),
      upsert: jest.fn().mockResolvedValue({}),
      deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    instrument: {
      findUniqueOrThrow: jest.fn().mockResolvedValue(appleRow),
    },
  } as unknown as PrismaService;

  const instruments = {
    findById: jest.fn().mockResolvedValue({ id: 'i1' }),
  } as unknown as InstrumentService;

  const marketQuote = {
    getQuoteChanges: jest
      .fn()
      .mockResolvedValue(new Map([['XNAS:AAPL', appleQuote]])),
    getQuoteChange: jest.fn().mockResolvedValue(appleQuote),
  } as unknown as MarketQuoteService;

  return {
    service: new WatchlistService(prisma, instruments, marketQuote),
    prisma,
    instruments,
    marketQuote,
  };
}

describe('WatchlistService', () => {
  it('lists items enriched with quote and change', async () => {
    const { service } = setup({ items: [{ instrument: appleRow }] });
    const [view] = await service.list('u1');
    expect(view.symbol).toBe('AAPL');
    expect(view.lastPrice).toBe('231.27');
    expect(view.change).toBe('11.27');
    expect(view.changePercent).toBe('5.1227');
  });

  it('leaves quote fields null when no quote', async () => {
    const { service, marketQuote } = setup({ items: [{ instrument: appleRow }] });
    (marketQuote.getQuoteChanges as jest.Mock).mockResolvedValue(new Map());
    const [view] = await service.list('u1');
    expect(view.lastPrice).toBeNull();
    expect(view.change).toBeNull();
  });

  it('rejects adding an unknown instrument', async () => {
    const { service, instruments } = setup();
    (instruments.findById as jest.Mock).mockResolvedValue(null);
    await expect(service.add('u1', 'x')).rejects.toThrow('Instrument not found');
  });

  it('adds via upsert and returns view with quote', async () => {
    const { service, prisma } = setup();
    const view = await service.add('u1', 'i1');
    expect(prisma.watchlistItem.upsert).toHaveBeenCalledTimes(1);
    expect(view.lastPrice).toBe('231.27');
  });

  it('removes idempotently', async () => {
    const { service, prisma } = setup();
    await service.remove('u1', 'i1');
    expect(prisma.watchlistItem.deleteMany).toHaveBeenCalledWith({
      where: { userId: 'u1', instrumentId: 'i1' },
    });
  });
});
