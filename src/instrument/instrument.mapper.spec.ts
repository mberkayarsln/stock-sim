import { Instrument as InstrumentRow } from '@prisma/client';
import { Currency } from '../common/money/currency.enum';
import { InstrumentType } from './domain/instrument-type.enum';
import { SymbolId } from './domain/symbol-id';
import { Stock } from './domain/stock';
import { Etf } from './domain/etf';
import { Fund } from './domain/fund';
import { toDomain, toPersistence } from './instrument.mapper';

function row(overrides: Partial<InstrumentRow>): InstrumentRow {
  return {
    id: 'id-1',
    exchange: 'XNAS',
    symbol: 'AAPL',
    type: 'STOCK',
    currency: 'USD',
    name: 'Apple Inc.',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as InstrumentRow;
}

describe('instrument mapper', () => {
  it('maps STOCK row to Stock (intraday)', () => {
    const inst = toDomain(row({ type: 'STOCK' }));
    expect(inst).toBeInstanceOf(Stock);
    expect(inst.type).toBe(InstrumentType.STOCK);
    expect(inst.supportsIntradayTrading()).toBe(true);
    expect(inst.symbolId.key).toBe('XNAS:AAPL');
    expect(inst.currency).toBe(Currency.USD);
  });

  it('maps ETF row to Etf (intraday)', () => {
    const inst = toDomain(row({ type: 'ETF', symbol: 'SPY' }));
    expect(inst).toBeInstanceOf(Etf);
    expect(inst.supportsIntradayTrading()).toBe(true);
  });

  it('maps FUND row to Fund (no intraday)', () => {
    const inst = toDomain(row({ type: 'FUND' }));
    expect(inst).toBeInstanceOf(Fund);
    expect(inst.supportsIntradayTrading()).toBe(false);
  });

  it('toPersistence pulls exchange/symbol from SymbolId', () => {
    const data = toPersistence({
      symbolId: SymbolId.of('xnas', 'msft'),
      type: InstrumentType.STOCK,
      currency: Currency.USD,
      name: 'Microsoft',
    });
    expect(data).toEqual({
      exchange: 'XNAS',
      symbol: 'MSFT',
      type: InstrumentType.STOCK,
      currency: Currency.USD,
      name: 'Microsoft',
    });
  });
});
