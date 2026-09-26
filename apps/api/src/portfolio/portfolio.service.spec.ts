import { Decimal } from 'decimal.js';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { MarketQuoteService } from '../marketdata/quote/market-quote.service';
import { PortfolioService } from './portfolio.service';

const pd = (v: string) => new Prisma.Decimal(v);

function setup(opts: {
  positions?: any[];
  wallets?: any[];
  sells?: any[];
  quote?: string | 'throw';
}) {
  const prisma = {
    position: {
      findMany: jest.fn().mockResolvedValue(opts.positions ?? []),
    },
    wallet: {
      findMany: jest.fn().mockResolvedValue(opts.wallets ?? []),
    },
    order: {
      findMany: jest.fn().mockResolvedValue(opts.sells ?? []),
    },
  } as unknown as PrismaService;

  const marketQuote = {
    getQuoteChanges: jest.fn().mockResolvedValue(
      opts.quote === 'throw' || opts.quote === undefined
        ? new Map()
        : new Map([
            [
              'XNAS:AAPL',
              {
                price: new Decimal(opts.quote),
                at: new Date(),
                change: new Decimal('5'),
                changePercent: new Decimal('4'),
              },
            ],
          ]),
    ),
  } as unknown as MarketQuoteService;

  return { service: new PortfolioService(prisma, marketQuote) };
}

const applePos = {
  instrumentId: 'i1',
  quantity: pd('10'),
  avgCost: pd('100'),
  instrument: {
    exchange: 'XNAS',
    symbol: 'AAPL',
    name: 'Apple',
    currency: 'USD',
  },
};

describe('PortfolioService.getPositions', () => {
  it('values a position with the current quote', async () => {
    const { service } = setup({ positions: [applePos], quote: '120' });
    const [view] = await service.getPositions('u1');

    expect(view.valued).toBe(true);
    expect(view.marketValue).toBe('1200');
    expect(view.unrealizedPnl).toBe('200');
    expect(view.unrealizedPct).toBe('20');
    expect(view.currentPrice).toBe('120');
  });

  it('marks a position unvalued when quote fails', async () => {
    const { service } = setup({ positions: [applePos], quote: 'throw' });
    const [view] = await service.getPositions('u1');

    expect(view.valued).toBe(false);
    expect(view.currentPrice).toBeNull();
    expect(view.marketValue).toBeNull();
    expect(view.unrealizedPnl).toBeNull();
  });

  it('skips zero-quantity positions', async () => {
    const { service } = setup({
      positions: [{ ...applePos, quantity: pd('0') }],
    });
    expect(await service.getPositions('u1')).toHaveLength(0);
  });
});

describe('PortfolioService.getSummary', () => {
  it('aggregates cost, market value, realized, cash and equity per currency', async () => {
    const { service } = setup({
      positions: [applePos],
      wallets: [{ currency: 'USD', balance: pd('5000') }],
      sells: [
        { realizedPnl: pd('99.4'), instrument: { currency: 'USD' } },
      ],
      quote: '120',
    });

    const summary = await service.getSummary('u1');
    const usd = summary.byCurrency.find((c) => c.currency === 'USD')!;

    expect(usd.cost).toBe('1000');
    expect(usd.marketValue).toBe('1200');
    expect(usd.unrealizedPnl).toBe('200');
    expect(usd.realizedPnl).toBe('99.4');
    expect(usd.cash).toBe('5000');
    expect(usd.equity).toBe('6200');
    expect(usd.complete).toBe(true);
    expect(usd.unvaluedCount).toBe(0);
  });

  it('surfaces unvalued positions so equity is not silently understated', async () => {
    const { service } = setup({
      positions: [applePos],
      wallets: [{ currency: 'USD', balance: pd('5000') }],
      quote: 'throw',
    });

    const summary = await service.getSummary('u1');
    const usd = summary.byCurrency.find((c) => c.currency === 'USD')!;

    expect(usd.marketValue).toBe('0');
    expect(usd.equity).toBe('5000');
    expect(usd.complete).toBe(false);
    expect(usd.unvaluedCount).toBe(1);
    expect(usd.unvaluedSymbols).toContain('AAPL');
  });
});
