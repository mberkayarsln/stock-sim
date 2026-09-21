import { Decimal } from 'decimal.js';
import { SymbolId } from '../../instrument/domain/symbol-id';
import { MockMarketDataProvider } from './mock-market-data.provider';

describe('MockMarketDataProvider', () => {
  const provider = new MockMarketDataProvider();
  const aapl = SymbolId.of('XNAS', 'AAPL');

  it('returns a Decimal quote with timestamp', async () => {
    const q = await provider.getQuote(aapl);
    expect(q.price).toBeInstanceOf(Decimal);
    expect(q.price.greaterThan(0)).toBe(true);
    expect(q.at).toBeInstanceOf(Date);
    expect(q.symbolId.key).toBe('XNAS:AAPL');
  });

  it('is deterministic per symbol', async () => {
    const a = await provider.getQuote(aapl);
    const b = await provider.getQuote(aapl);
    expect(a.price.equals(b.price)).toBe(true);
  });

  it('returns a candle when range is valid', async () => {
    const candles = await provider.getCandles(
      aapl,
      new Date('2026-09-16T13:30:00Z'),
      new Date('2026-09-16T20:00:00Z'),
    );
    expect(candles).toHaveLength(1);
    expect(candles[0].close).toBeInstanceOf(Decimal);
  });

  it('returns empty for non-positive range', async () => {
    const t = new Date('2026-09-16T13:30:00Z');
    expect(await provider.getCandles(aapl, t, t)).toEqual([]);
  });

  it('subscribe returns an unsubscribe function', () => {
    const unsub = provider.subscribe(aapl, () => undefined);
    expect(typeof unsub).toBe('function');
    expect(() => unsub()).not.toThrow();
  });
});
