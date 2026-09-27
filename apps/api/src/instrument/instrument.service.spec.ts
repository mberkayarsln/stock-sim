import { NotFoundException } from '@nestjs/common';
import { Currency, InstrumentType } from '@prisma/client';
import { InstrumentService } from './instrument.service';
import { PrismaService } from '../prisma/prisma.service';

function row(overrides: Record<string, unknown> = {}) {
  return {
    id: 'i1',
    exchange: 'NASDAQ',
    symbol: 'AAPL',
    type: InstrumentType.STOCK,
    currency: Currency.USD,
    name: 'Apple Inc.',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe('InstrumentService', () => {
  let prisma: { instrument: { findUnique: jest.Mock; findMany: jest.Mock } };
  let service: InstrumentService;

  beforeEach(() => {
    prisma = { instrument: { findUnique: jest.fn(), findMany: jest.fn() } };
    service = new InstrumentService(prisma as unknown as PrismaService);
  });

  it('returns a view by id', async () => {
    prisma.instrument.findUnique.mockResolvedValue(row());
    await expect(service.findById('i1')).resolves.toMatchObject({ symbol: 'AAPL', mic: 'XNAS' });
  });

  it('throws when id is missing', async () => {
    prisma.instrument.findUnique.mockResolvedValue(null);
    await expect(service.findById('nope')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('looks up by normalized (exchange, symbol)', async () => {
    prisma.instrument.findUnique.mockResolvedValue(row());
    await service.findBySymbol('nasdaq', 'aapl');
    expect(prisma.instrument.findUnique).toHaveBeenCalledWith({
      where: { exchange_symbol: { exchange: 'NASDAQ', symbol: 'AAPL' } },
    });
  });

  it('maps search results to views', async () => {
    prisma.instrument.findMany.mockResolvedValue([row(), row({ id: 'i2', symbol: 'MSFT', name: 'Microsoft' })]);
    const results = await service.search('a', 20);
    expect(results).toHaveLength(2);
    expect(results[1]).toMatchObject({ symbol: 'MSFT' });
  });
});
