import { Decimal } from 'decimal.js';
import { ConfigService } from '@nestjs/config';
import { SymbolId } from '../../instrument/domain/symbol-id';
import { AlpacaMarketDataProvider } from './alpaca-market-data.provider';

const config = {
  getOrThrow: (key: string) => {
    const map: Record<string, string | number> = {
      ALPACA_DATA_URL: 'https://data.alpaca.markets',
      ALPACA_FEED: 'sip',
      ALPACA_KEY_ID: 'key',
      ALPACA_SECRET_KEY: 'secret',
      ALPACA_POLL_MS: 300000,
    };
    return map[key];
  },
} as unknown as ConfigService;

function mockFetch(body: unknown): void {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => body,
    text: async () => JSON.stringify(body),
  }) as unknown as typeof fetch;
}

describe('AlpacaMarketDataProvider.getQuotes (batch)', () => {
  afterEach(() => jest.restoreAllMocks());

  it('requests the multi-symbol endpoint and maps by symbolId key', async () => {
    mockFetch({
      trades: {
        AAPL: { t: '2026-09-16T13:45:00Z', p: 231.27, s: 1, x: 'V' },
        MSFT: { t: '2026-09-16T13:45:01Z', p: 410.5, s: 1, x: 'V' },
      },
    });
    const provider = new AlpacaMarketDataProvider(config);

    const quotes = await provider.getQuotes([
      SymbolId.of('XNAS', 'AAPL'),
      SymbolId.of('XNAS', 'MSFT'),
    ]);

    const url = (global.fetch as jest.Mock).mock.calls[0][0] as string;
    expect(url).toBe(
      'https://data.alpaca.markets/v2/stocks/trades/latest?symbols=AAPL,MSFT&feed=sip',
    );
    expect(quotes.get('XNAS:AAPL')!.price.equals(new Decimal('231.27'))).toBe(
      true,
    );
    expect(quotes.get('XNAS:MSFT')!.price.equals(new Decimal('410.5'))).toBe(
      true,
    );
  });

  it('omits symbols with no returned trade', async () => {
    mockFetch({
      trades: { AAPL: { t: '2026-09-16T13:45:00Z', p: 100, s: 1, x: 'V' } },
    });
    const provider = new AlpacaMarketDataProvider(config);

    const quotes = await provider.getQuotes([
      SymbolId.of('XNAS', 'AAPL'),
      SymbolId.of('XNAS', 'NOPE'),
    ]);

    expect(quotes.has('XNAS:AAPL')).toBe(true);
    expect(quotes.has('XNAS:NOPE')).toBe(false);
  });

  it('returns empty map for empty input without calling the API', async () => {
    mockFetch({ trades: {} });
    const provider = new AlpacaMarketDataProvider(config);
    const quotes = await provider.getQuotes([]);
    expect(quotes.size).toBe(0);
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
