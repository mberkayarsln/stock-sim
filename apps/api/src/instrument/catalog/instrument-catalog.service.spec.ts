import { InstrumentType } from '../domain/instrument-type.enum';
import { InstrumentCatalogService } from './instrument-catalog.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AssetSource } from './asset-source.port';

describe('InstrumentCatalogService', () => {
  let prisma: {
    instrument: { findMany: jest.Mock; createMany: jest.Mock };
  };
  let source: jest.Mocked<AssetSource>;
  let service: InstrumentCatalogService;

  beforeEach(() => {
    prisma = { instrument: { findMany: jest.fn(), createMany: jest.fn() } };
    source = { listActiveUsEquities: jest.fn() };
    service = new InstrumentCatalogService(prisma as unknown as PrismaService, source);
  });

  it('inserts only assets that are not already in the catalog', async () => {
    source.listActiveUsEquities.mockResolvedValue([
      { exchange: 'NASDAQ', symbol: 'AAPL', name: 'Apple Inc.', type: InstrumentType.STOCK },
      { exchange: 'NASDAQ', symbol: 'MSFT', name: 'Microsoft', type: InstrumentType.STOCK },
    ]);
    prisma.instrument.findMany.mockResolvedValue([{ exchange: 'NASDAQ', symbol: 'AAPL' }]);
    prisma.instrument.createMany.mockResolvedValue({ count: 1 });

    const result = await service.sync();

    expect(result).toEqual({ fetched: 2, added: 1, skipped: 1 });
    const created = prisma.instrument.createMany.mock.calls[0][0].data;
    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({ symbol: 'MSFT', currency: 'USD' });
  });

  it('deduplicates repeated symbols within the feed', async () => {
    source.listActiveUsEquities.mockResolvedValue([
      { exchange: 'nasdaq', symbol: 'aapl', name: 'Apple', type: InstrumentType.STOCK },
      { exchange: 'NASDAQ', symbol: 'AAPL', name: 'Apple Inc.', type: InstrumentType.STOCK },
    ]);
    prisma.instrument.findMany.mockResolvedValue([]);
    prisma.instrument.createMany.mockResolvedValue({ count: 1 });

    const result = await service.sync();

    expect(prisma.instrument.createMany.mock.calls[0][0].data).toHaveLength(1);
    expect(result.added).toBe(1);
  });
});
