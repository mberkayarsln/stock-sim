import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { MarketQuoteService } from '../marketdata/market-quote.service';
import { AccountCashService } from './account/account-cash.service';
import { PortfolioService } from './portfolio.service';
import { OptionMarketService } from '../marketdata/options/option-market.service';

const D = (v: string) => new Prisma.Decimal(v);

describe('PortfolioService.listPositionViews', () => {
  it('values option contracts at the option mark with their multiplier', async () => {
    const prisma = {
      position: {
        findMany: jest.fn().mockResolvedValue([
          {
            instrumentId: 'o1',
            quantity: D('2'),
            reserved: D('0'),
            avgCost: D('3.5'),
            instrument: { symbol: 'AAPL261120C00400000', exchange: 'OPRA', currency: 'USD', type: 'OPTION', multiplier: 100 },
          },
        ]),
      },
    };
    const quotes = { getQuotes: jest.fn().mockResolvedValue([]) };
    const options = { quotes: jest.fn().mockResolvedValue([{ symbol: 'AAPL261120C00400000', bid: D('4.9'), ask: D('5.1'), mark: D('5'), at: new Date() }]) };
    const service = new PortfolioService(prisma as unknown as PrismaService, {} as AccountCashService, quotes as unknown as MarketQuoteService, options as unknown as OptionMarketService);

    const [view] = await service.listPositionViews('u1');

    expect(view).toMatchObject({ quantity: '2', marketValue: '1000', unrealizedPnl: '300' });
  });

  it('reports the quantity still free to sell next to the total', async () => {
    const prisma = {
      position: {
        findMany: jest.fn().mockResolvedValue([
          {
            instrumentId: 'i1',
            quantity: D('10'),
            reserved: D('6'),
            avgCost: D('300'),
            instrument: { symbol: 'AAPL', exchange: 'NASDAQ', currency: 'USD', type: 'STOCK', multiplier: 1 },
          },
        ]),
      },
    };
    const quotes = { getQuotes: jest.fn().mockResolvedValue([{ symbol: 'AAPL', price: D('350') }]) };
    const service = new PortfolioService(prisma as unknown as PrismaService, {} as AccountCashService, quotes as unknown as MarketQuoteService, { quotes: jest.fn() } as unknown as OptionMarketService);

    const [view] = await service.listPositionViews('u1');

    expect(view).toMatchObject({ quantity: '10', available: '4', marketValue: '3500', unrealizedPnl: '500' });
  });
});
