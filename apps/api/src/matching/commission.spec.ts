import { Decimal } from 'decimal.js';
import { computeCommission } from './commission';

describe('computeCommission', () => {
  it('applies rate to notional', () => {
    const c = computeCommission(new Decimal('1000'), new Decimal('0.001'));
    expect(c.equals(new Decimal('1'))).toBe(true);
  });

  it('stays precise with fractional notional', () => {
    const c = computeCommission(new Decimal('231.27'), new Decimal('0.001'));
    expect(c.toString()).toBe('0.23127');
  });
});
