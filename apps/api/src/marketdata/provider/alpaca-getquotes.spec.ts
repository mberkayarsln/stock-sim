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

function tradesFor(symbol: string, price: number) {
  return {
    symbol,
    trades: [{ t: '2026-09-16T13:45:00Z', p: price, s: 1, x: 'V' }],
    next_page_token: null,
  };
}

describe('AlpacaMarketDataProvider.getQuotes (parallel delayed)', () => {
  afterEach(() => jest.restoreAllMocks());

  it('resolves a quote per symbol via delayed history', async () => {
    global.fetch = jest.fn().mockImplementation((url: string) => {
      const price = url.includes('/AAPL/') ? 231.27 : 410.5;
      const body = tradesFor(url.includes('/AAPL/') ? 'AAPL' : 'MSFT', price);
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => body,
        text: async () => JSON.stringify(body),
      });
    }) as unknown as typeof fetch;

    const provider = new AlpacaMarketDataProvider(config);
    const quotes = await provider.getQuotes([
      SymbolId.of('XNAS', 'AAPL'),
      SymbolId.of('XNAS', 'MSFT'),
    ]);

    expect(quotes.get('XNAS:AAPL')!.price.equals(new Decimal('231.27'))).toBe(
      true,
    );
    expect(quotes.get('XNAS:MSFT')!.price.equals(new Decimal('410.5'))).toBe(
      true,
    );
  });

  it('omits a symbol whose request fails', async () => {
    global.fetch = jest.fn().mockImplementation((url: string) => {
      if (url.includes('/NOPE/')) {
        return Promise.resolve({
          ok: false,
          status: 404,
          json: async () => ({}),
          text: async () => 'not found',
        });
      }
      const body = tradesFor('AAPL', 100);
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => body,
        text: async () => JSON.stringify(body),
      });
    }) as unknown as typeof fetch;

    const provider = new AlpacaMarketDataProvider(config);
    const quotes = await provider.getQuotes([
      SymbolId.of('XNAS', 'AAPL'),
      SymbolId.of('XNAS', 'NOPE'),
    ]);

    expect(quotes.has('XNAS:AAPL')).toBe(true);
    expect(quotes.has('XNAS:NOPE')).toBe(false);
  });

  it('returns empty map for empty input', async () => {
    const provider = new AlpacaMarketDataProvider(config);
    expect((await provider.getQuotes([])).size).toBe(0);
  });
});
