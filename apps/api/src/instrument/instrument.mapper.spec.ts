import { Instrument as InstrumentRow, Currency, InstrumentType } from '@prisma/client';
import { toView } from './instrument.mapper';

function row(overrides: Partial<InstrumentRow> = {}): InstrumentRow {
  return {
    id: 'i1',
    exchange: 'nasdaq',
    symbol: 'aapl',
    type: InstrumentType.STOCK,
    currency: Currency.USD,
    name: 'Apple Inc.',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as InstrumentRow;
}

describe('instrument mapper', () => {
  it('normalizes and derives MIC in the view', () => {
    const view = toView(row());
    expect(view).toMatchObject({
      id: 'i1',
      exchange: 'NASDAQ',
      symbol: 'AAPL',
      mic: 'XNAS',
      type: InstrumentType.STOCK,
      currency: Currency.USD,
      name: 'Apple Inc.',
    });
  });
});
