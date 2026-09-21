import { PrismaService } from '../prisma/prisma.service';
import { InstrumentService } from './instrument.service';

describe('InstrumentService.search', () => {
  it('searches symbol and name case-insensitively and maps to views', async () => {
    const findMany = jest.fn().mockResolvedValue([
      {
        id: 'i1',
        exchange: 'XNAS',
        symbol: 'AAPL',
        name: 'Apple',
        type: 'STOCK',
        currency: 'USD',
      },
    ]);
    const prisma = {
      instrument: { findMany },
    } as unknown as PrismaService;

    const views = await new InstrumentService(prisma).search('app', 20);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [
            { symbol: { contains: 'app', mode: 'insensitive' } },
            { name: { contains: 'app', mode: 'insensitive' } },
          ],
        },
        take: 20,
        orderBy: { symbol: 'asc' },
      }),
    );
    expect(views[0]).toEqual({
      id: 'i1',
      exchange: 'XNAS',
      symbol: 'AAPL',
      name: 'Apple',
      type: 'STOCK',
      currency: 'USD',
    });
  });
});
