import { Decimal } from 'decimal.js';
import { PrismaService } from '../prisma/prisma.service';
import { InstrumentService } from '../instrument/instrument.service';
import { MarketDataProvider } from '../marketdata/provider/market-data-provider.interface';
import { SymbolId } from '../instrument/domain/symbol-id';
import { WatchlistService } from './watchlist.service';

const appleRow = {
  id: 'i1',
  exchange: 'XNAS',
  symbol: 'AAPL',
  name: 'Apple',
  type: 'STOCK',
  currency: 'USD',
};

function setup(opts: { items?: any[]; quoteThrows?: boolean } = {}) {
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

  const provider = {
    getQuotes: opts.quoteThrows
      ? jest.fn().mockRejectedValue(new Error('down'))
      : jest.fn().mockResolvedValue(
          new Map([
            [
              'XNAS:AAPL',
              {
                symbolId: SymbolId.of('XNAS', 'AAPL'),
                price: new Decimal('231.27'),
                at: new Date('2026-09-16T13:45:00Z'),
              },
            ],
          ]),
        ),
  } as unknown as MarketDataProvider;

  return {
    service: new WatchlistService(prisma, instruments, provider),
    prisma,
    instruments,
  };
}

describe('WatchlistService', () => {
  it('lists items enriched with last quote', async () => {
    const { service } = setup({ items: [{ instrument: appleRow }] });
    const [view] = await service.list('u1');
    expect(view.symbol).toBe('AAPL');
    expect(view.lastPrice).toBe('231.27');
    expect(view.lastPriceAt).toBe('2026-09-16T13:45:00.000Z');
  });

  it('returns null price when quote feed fails', async () => {
    const { service } = setup({
      items: [{ instrument: appleRow }],
      quoteThrows: true,
    });
    const [view] = await service.list('u1');
    expect(view.lastPrice).toBeNull();
    expect(view.lastPriceAt).toBeNull();
  });

  it('rejects adding an unknown instrument', async () => {
    const { service, instruments } = setup();
    (instruments.findById as jest.Mock).mockResolvedValue(null);
    await expect(service.add('u1', 'x')).rejects.toThrow('Instrument not found');
  });

  it('adds via upsert (idempotent) and returns view with quote', async () => {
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
