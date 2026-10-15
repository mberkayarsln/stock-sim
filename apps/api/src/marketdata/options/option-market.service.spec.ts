import { OptionType, Prisma } from '@prisma/client';
import { MarketQuoteService } from '../market-quote.service';
import { AlpacaOptionsClient, toChainRow } from './alpaca-options.client';
import { OptionMarketService, windowAround } from './option-market.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { OptionQuoteCache } from './option-quote-cache';
import { OptionChainRow, markOf } from './option-types';

const D = (v: string) => new Prisma.Decimal(v);
const liveCache = () => new OptionQuoteCache({ emit: jest.fn() } as unknown as EventEmitter2);

const row = (strike: string): OptionChainRow => ({
  symbol: `X${strike}`,
  strike: D(strike),
  type: OptionType.CALL,
  expiration: '2026-11-20',
  bid: null,
  ask: null,
  mark: null,
  last: null,
  previousClose: null,
  delta: null,
  impliedVolatility: null,
  quoteAt: null,
});

describe('option market data', () => {
  it('marks at the midpoint and falls back to the side that exists', () => {
    expect(markOf(D('17.28'), D('17.51'))?.toString()).toBe('17.395');
    expect(markOf(D('0'), D('0.05'))?.toString()).toBe('0.05');
    expect(markOf(null, null)).toBeNull();
  });

  it('maps a raw snapshot into a chain row', () => {
    const mapped = toChainRow(
      'AAPL261120C00335000',
      { strike: D('335'), type: OptionType.CALL, expiration: '2026-11-20' },
      {
        latestQuote: { ap: 17.51, bp: 17.28, t: '2026-10-15T16:48:59.239Z' },
        latestTrade: { p: 16.75 },
        prevDailyBar: { c: 17.32 },
        greeks: { delta: 0.6582 },
        impliedVolatility: 0.2689,
      },
    );
    expect(mapped).toMatchObject({ bid: D('17.28'), ask: D('17.51'), mark: D('17.395'), last: D('16.75'), previousClose: D('17.32'), delta: 0.6582 });
    expect(mapped.quoteAt?.toISOString()).toBe('2026-10-15T16:48:59.239Z');
  });

  it('keeps ten strikes on each side of the underlying price', () => {
    const rows = Array.from({ length: 40 }, (_, i) => row(String(300 + i * 5)));
    const picked = windowAround(rows, D('402'));
    expect(picked).toHaveLength(20);
    expect(picked[0].strike.toString()).toBe('350');
    expect(picked[19].strike.toString()).toBe('445');

    expect(windowAround(rows, D('100'))[0].strike.toString()).toBe('300');
    expect(windowAround(rows, D('999'))[19].strike.toString()).toBe('495');
  });

  it('builds a chain for the requested expiration and side and caches it briefly', async () => {
    const snapshots = new Map([
      ['AAPL261120C00400000', { latestQuote: { ap: 2, bp: 1.8, t: '2026-10-15T16:00:00Z' } }],
      ['AAPL261120P00400000', { latestQuote: { ap: 9, bp: 8, t: '2026-10-15T16:00:00Z' } }],
      ['AAPL261218C00400000', { latestQuote: { ap: 5, bp: 4.5, t: '2026-10-15T16:00:00Z' } }],
    ]);
    const client = { getChain: jest.fn().mockResolvedValue(snapshots) } as unknown as AlpacaOptionsClient;
    const stocks = { getQuote: jest.fn().mockResolvedValue({ symbol: 'AAPL', price: D('398'), at: new Date() }) } as unknown as MarketQuoteService;
    const service = new OptionMarketService(client, stocks, liveCache());

    const chain = await service.chain('aapl', '2026-11-20', OptionType.CALL);
    expect(chain.underlyingPrice?.toString()).toBe('398');
    expect(chain.rows.map((r) => r.symbol)).toEqual(['AAPL261120C00400000']);
    expect(chain.rows[0].mark?.toString()).toBe('1.9');

    await service.chain('AAPL', '2026-11-20', OptionType.CALL);
    expect(client.getChain).toHaveBeenCalledTimes(1);
  });

  it('lists upcoming expirations once, sorted and unique', async () => {
    const contract = (expiration: string) => ({ symbol: 's', underlying: 'AAPL', expiration, type: OptionType.CALL, strike: D('1'), multiplier: 100 });
    const client = { listContracts: jest.fn().mockResolvedValue([contract('2026-12-18'), contract('2026-11-20'), contract('2026-11-20')]) } as unknown as AlpacaOptionsClient;
    const service = new OptionMarketService(client, {} as MarketQuoteService, liveCache());
    expect(await service.expirations('AAPL', '2026-10-15')).toEqual(['2026-11-20', '2026-12-18']);
  });

  it('combines snapshot, contract and underlying price into a contract detail', async () => {
    const client = {
      getContract: jest.fn().mockResolvedValue({ symbol: 'SOFI261016C00015000', underlying: 'SOFI', expiration: '2026-10-16', type: OptionType.CALL, strike: D('15'), multiplier: 100, openInterest: 14816 }),
      getSnapshot: jest.fn().mockResolvedValue({
        latestQuote: { bp: 0.08, ap: 0.09, bs: 712, as: 665, t: '2026-10-15T18:00:00Z' },
        latestTrade: { p: 0.09 },
        dailyBar: { h: 0.09, l: 0.01, v: 24599 },
        prevDailyBar: { c: 0.04 },
        greeks: { delta: 0.3091, gamma: 0.8252, theta: -0.0613, vega: 0.0041 },
        impliedVolatility: 0.4964,
      }),
    } as unknown as AlpacaOptionsClient;
    const stocks = { getQuote: jest.fn().mockResolvedValue({ symbol: 'SOFI', price: D('14.78'), at: new Date() }) } as unknown as MarketQuoteService;
    const detail = await new OptionMarketService(client, stocks, liveCache()).detail('sofi261016c00015000');
    expect(detail).toMatchObject({
      underlying: 'SOFI',
      strike: D('15'),
      bid: D('0.08'),
      ask: D('0.09'),
      bidSize: 712,
      askSize: 665,
      mark: D('0.085'),
      high: D('0.09'),
      low: D('0.01'),
      volume: 24599,
      openInterest: 14816,
      gamma: 0.8252,
      underlyingPrice: D('14.78'),
    });
    expect(await new OptionMarketService(client, stocks, liveCache()).detail('not-an-option')).toBeNull();
  });

  it('prefers a newer streamed quote over the snapshot in chains and details', async () => {
    const live = liveCache();
    live.set({ symbol: 'SOFI261016C00015000', bid: D('0.1'), ask: D('0.12'), mark: D('0.11'), at: new Date('2026-10-15T18:00:05Z'), bidSize: 40, askSize: 50 });
    const snapshot = { latestQuote: { bp: 0.08, ap: 0.09, bs: 712, as: 665, t: '2026-10-15T18:00:00Z' } };
    const client = {
      getChain: jest.fn().mockResolvedValue(new Map([['SOFI261016C00015000', snapshot]])),
      getContract: jest.fn().mockResolvedValue({ symbol: 'SOFI261016C00015000', underlying: 'SOFI', expiration: '2026-10-16', type: OptionType.CALL, strike: D('15'), multiplier: 100 }),
      getSnapshot: jest.fn().mockResolvedValue(snapshot),
    } as unknown as AlpacaOptionsClient;
    const stocks = { getQuote: jest.fn().mockResolvedValue(null) } as unknown as MarketQuoteService;
    const service = new OptionMarketService(client, stocks, live);

    const chain = await service.chain('SOFI', '2026-10-16', OptionType.CALL);
    expect(chain.rows[0]).toMatchObject({ bid: D('0.1'), ask: D('0.12'), mark: D('0.11') });
    expect(chain.rows[0].quoteAt?.toISOString()).toBe('2026-10-15T18:00:05.000Z');

    const detail = await service.detail('SOFI261016C00015000');
    expect(detail).toMatchObject({ bid: D('0.1'), ask: D('0.12'), bidSize: 40, askSize: 50 });

    live.set({ symbol: 'SOFI261016C00015000', bid: D('0.01'), ask: D('0.02'), mark: D('0.015'), at: new Date('2026-10-15T17:00:00Z') });
    expect((await service.detail('SOFI261016C00015000'))?.bid?.toString()).toBe('0.1');
  });

  it('serves streamed quotes directly and fetches only the missing ones', async () => {
    const live = liveCache();
    live.set({ symbol: 'AAPL261016C00342500', bid: D('2.26'), ask: D('2.34'), mark: D('2.3'), at: new Date() });
    const rest = { symbol: 'AAPL261016C00350000', bid: D('0.14'), ask: D('0.19'), mark: D('0.165'), at: new Date() };
    const client = { getLatestQuotes: jest.fn().mockResolvedValue([rest]) } as unknown as AlpacaOptionsClient;
    const service = new OptionMarketService(client, {} as MarketQuoteService, live);

    const quotes = await service.quotes(['aapl261016c00342500', 'AAPL261016C00350000']);
    expect(quotes.map((q) => q.symbol).sort()).toEqual(['AAPL261016C00342500', 'AAPL261016C00350000']);
    expect(client.getLatestQuotes).toHaveBeenCalledWith(['AAPL261016C00350000']);

    await service.quotes(['AAPL261016C00342500']);
    expect(client.getLatestQuotes).toHaveBeenCalledTimes(1);
  });
});
