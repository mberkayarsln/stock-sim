import { Decimal } from 'decimal.js';
import { SymbolId } from '../../instrument/domain/symbol-id';
import { MarketDataProvider } from '../provider/market-data-provider.interface';
import { MarketQuoteService } from './market-quote.service';

const sym = SymbolId.of('XNAS', 'AAPL');

function bar(close: string) {
  return {
    symbolId: sym,
    open: new Decimal(close),
    high: new Decimal(close),
    low: new Decimal(close),
    close: new Decimal(close),
    volume: new Decimal('1'),
    at: new Date(),
  };
}

describe('MarketQuoteService', () => {
  it('computes change vs previous close (second-to-last daily bar)', async () => {
    const provider = {
      getQuote: jest.fn().mockResolvedValue({
        symbolId: sym,
        price: new Decimal('231'),
        at: new Date('2026-09-16T13:45:00Z'),
      }),
      getCandles: jest.fn().mockResolvedValue([bar('200'), bar('220')]),
    } as unknown as MarketDataProvider;

    const svc = new MarketQuoteService(provider);
    const qc = (await svc.getQuoteChange(sym))!;

    expect(qc.price.equals(new Decimal('231'))).toBe(true);
    expect(qc.change!.equals(new Decimal('31'))).toBe(true);
    expect(qc.changePercent!.equals(new Decimal('15.5'))).toBe(true);
  });

  it('null change when no previous close', async () => {
    const provider = {
      getQuote: jest.fn().mockResolvedValue({
        symbolId: sym,
        price: new Decimal('231'),
        at: new Date(),
      }),
      getCandles: jest.fn().mockResolvedValue([]),
    } as unknown as MarketDataProvider;

    const svc = new MarketQuoteService(provider);
    const qc = (await svc.getQuoteChange(sym))!;
    expect(qc.change).toBeNull();
    expect(qc.changePercent).toBeNull();
  });

  it('returns null when quote fails', async () => {
    const provider = {
      getQuote: jest.fn().mockRejectedValue(new Error('down')),
      getCandles: jest.fn(),
    } as unknown as MarketDataProvider;

    const svc = new MarketQuoteService(provider);
    expect(await svc.getQuoteChange(sym)).toBeNull();
  });
});
