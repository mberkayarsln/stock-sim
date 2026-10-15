import { InstrumentType } from './instrument-type.enum';
import { behaviorFor } from './instrument-behavior';
import { D } from '../../common/prisma/decimal';

describe('instrument behavior', () => {
  it('returns a behavior per type', () => {
    expect(behaviorFor(InstrumentType.STOCK).type).toBe(InstrumentType.STOCK);
    expect(behaviorFor(InstrumentType.ETF).type).toBe(InstrumentType.ETF);
    expect(behaviorFor(InstrumentType.FUND).type).toBe(InstrumentType.FUND);
    expect(behaviorFor(InstrumentType.OPTION).type).toBe(InstrumentType.OPTION);
  });

  it('uses whole-share steps for stocks', () => {
    const stock = behaviorFor(InstrumentType.STOCK);
    expect(stock.quantityStep().toString()).toBe('1');
    expect(stock.normalizeQuantity(D('3.9')).toString()).toBe('3');
    expect(stock.normalizeQuantity(D('10')).toString()).toBe('10');
  });
});
