import { Decimal } from 'decimal.js';
import { ConfigService } from '@nestjs/config';
import { SymbolId } from '../../instrument/domain/symbol-id';
import { AlpacaMarketDataProvider } from './alpaca-market-data.provider';

const config = {
  getOrThrow: (key: string) => {
    const map: Record<string, string | number> = {
      ALPACA_DATA_URL: 'https://data.alpaca.markets',
      ALPACA_FEED: 'sip',
      ALPACA_SIP_DELAY_MS: 960000,
      ALPACA_KEY_ID: 'key',
      ALPACA_SECRET_KEY: 'secret',
      ALPACA_POLL_MS: 300000,
    };
    return map[key];
  },
} as unknown as ConfigService;

const sym = SymbolId.of('XNAS', 'AAPL');

function mockFetch(body: unknown, ok = true, status = 200): void {
  global.fetch = jest.fn().mockResolvedValue({
    ok,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  }) as unknown as typeof fetch;
}

describe('AlpacaMarketDataProvider', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('maps the latest delayed trade to a Decimal quote with timestamp', async () => {
    mockFetch({
      symbol: 'AAPL',
      trades: [{ t: '2026-09-16T13:45:00Z', p: 231.27, s: 100, x: 'V' }],
      next_page_token: null,
    });
    const provider = new AlpacaMarketDataProvider(config);

    const q = await provider.getQuote(sym);

    expect(q.price.equals(new Decimal('231.27'))).toBe(true);
    expect(q.at.toISOString()).toBe('2026-09-16T13:45:00.000Z');
    expect(q.symbolId.key).toBe('XNAS:AAPL');
  });

  it('queries delayed SIP history (end lag, limit 1, desc)', async () => {
    mockFetch({
      symbol: 'AAPL',
      trades: [{ t: '2026-09-16T13:45:00Z', p: 1, s: 1, x: 'V' }],
      next_page_token: null,
    });
    const before = Date.now();
    const provider = new AlpacaMarketDataProvider(config);

    await provider.getQuote(sym);

    const url = (global.fetch as jest.Mock).mock.calls[0][0] as string;
    expect(url).toContain('/v2/stocks/AAPL/trades?');
    expect(url).toContain('feed=sip');
    expect(url).toContain('limit=1');
    expect(url).toContain('sort=desc');
    const end = new Date(
      decodeURIComponent(url.match(/end=([^&]+)/)![1]),
    ).getTime();
    expect(before - end).toBeGreaterThanOrEqual(960000 - 5000);

    const init = (global.fetch as jest.Mock).mock.calls[0][1];
    expect(init.headers['APCA-API-KEY-ID']).toBe('key');
  });

  it('throws when no delayed trade is returned', async () => {
    mockFetch({ symbol: 'AAPL', trades: [], next_page_token: null });
    const provider = new AlpacaMarketDataProvider(config);
    await expect(provider.getQuote(sym)).rejects.toThrow('No delayed trade');
  });

  it('maps bars to Decimal candles', async () => {
    mockFetch({
      symbol: 'AAPL',
      bars: [
        { t: '2026-09-16T00:00:00Z', o: 230.1, h: 232.5, l: 229.8, c: 231.27, v: 1000 },
      ],
      next_page_token: null,
    });
    const provider = new AlpacaMarketDataProvider(config);

    const candles = await provider.getCandles(
      sym,
      new Date('2026-09-16T00:00:00Z'),
      new Date('2026-09-17T00:00:00Z'),
    );

    expect(candles).toHaveLength(1);
    expect(candles[0].close.equals(new Decimal('231.27'))).toBe(true);
  });

  it('returns empty candle list when bars is null', async () => {
    mockFetch({ symbol: 'AAPL', bars: null, next_page_token: null });
    const provider = new AlpacaMarketDataProvider(config);

    const candles = await provider.getCandles(
      sym,
      new Date('2026-09-16T00:00:00Z'),
      new Date('2026-09-17T00:00:00Z'),
    );

    expect(candles).toEqual([]);
  });

  it('throws on non-200 response', async () => {
    mockFetch({ message: 'forbidden' }, false, 403);
    const provider = new AlpacaMarketDataProvider(config);
    await expect(provider.getQuote(sym)).rejects.toThrow('403');
  });
});
