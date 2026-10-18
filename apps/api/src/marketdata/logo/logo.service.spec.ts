import { LogoService } from './logo.service';
import { PrismaService } from '../../prisma/prisma.service';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse('2026-10-18T12:00:00Z');
const PNG = Buffer.from([137, 80, 78, 71]);

function setup(row: { data: Buffer; contentType: string; fetchedAt: Date } | null, remote: 'ok' | 'missing' | 'down' = 'ok') {
  const prisma = { stockLogo: { findUnique: jest.fn().mockResolvedValue(row), upsert: jest.fn().mockResolvedValue({}) } };
  const fetchMock = jest.fn().mockImplementation(async () => {
    if (remote === 'down') throw new Error('offline');
    if (remote === 'missing') return new Response('nope', { status: 404, headers: { 'content-type': 'text/plain' } });
    return new Response(Buffer.from([1, 2, 3]), { status: 200, headers: { 'content-type': 'image/png' } });
  });
  global.fetch = fetchMock as unknown as typeof fetch;
  return { prisma, fetchMock, service: new LogoService(prisma as unknown as PrismaService) };
}

const flush = () => new Promise((resolve) => setImmediate(resolve));

describe('LogoService', () => {
  it('serves a stored logo without asking the source', async () => {
    const { service, fetchMock } = setup({ data: PNG, contentType: 'image/png', fetchedAt: new Date(NOW - DAY) });
    const logo = await service.getLogo('aapl', NOW);
    expect(logo?.data.equals(PNG)).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('fetches and stores a logo it has never seen', async () => {
    const { service, prisma, fetchMock } = setup(null);
    const logo = await service.getLogo('MSFT', NOW);
    expect(logo?.contentType).toBe('image/png');
    expect(fetchMock).toHaveBeenCalledWith('https://financialmodelingprep.com/image-stock/MSFT.png');
    expect(prisma.stockLogo.upsert).toHaveBeenCalledWith(expect.objectContaining({ where: { symbol: 'MSFT' } }));
  });

  it('keeps serving an old stored logo when the refresh fails', async () => {
    const { service, prisma, fetchMock } = setup({ data: PNG, contentType: 'image/png', fetchedAt: new Date(NOW - 40 * DAY) }, 'down');
    const logo = await service.getLogo('NVDA', NOW);
    await flush();
    expect(logo?.data.equals(PNG)).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(prisma.stockLogo.upsert).not.toHaveBeenCalled();
  });

  it('replaces an old stored logo when the refresh succeeds', async () => {
    const { service, prisma } = setup({ data: PNG, contentType: 'image/png', fetchedAt: new Date(NOW - 40 * DAY) });
    await service.getLogo('NVDA', NOW);
    await flush();
    await flush();
    expect(prisma.stockLogo.upsert).toHaveBeenCalledTimes(1);
  });

  it('remembers a missing logo for a while instead of asking again', async () => {
    const { service, prisma, fetchMock } = setup(null, 'missing');
    expect(await service.getLogo('ZZZZ', NOW)).toBeNull();
    expect(await service.getLogo('ZZZZ', NOW + 1000)).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(prisma.stockLogo.upsert).not.toHaveBeenCalled();
  });

  it('still serves from the source when the database is unavailable', async () => {
    const { service, prisma } = setup(null);
    prisma.stockLogo.findUnique.mockRejectedValue(new Error('db down'));
    prisma.stockLogo.upsert.mockRejectedValue(new Error('db down'));
    expect((await service.getLogo('TSLA', NOW))?.contentType).toBe('image/png');
  });
});
