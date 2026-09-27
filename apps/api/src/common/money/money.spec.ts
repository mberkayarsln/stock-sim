import { Money } from './money';

describe('Money', () => {
  it('adds same-currency amounts without float drift', () => {
    const sum = Money.of('0.1', 'USD').plus(Money.of('0.2', 'USD'));
    expect(sum.amount.toString()).toBe('0.3');
  });

  it('multiplies by a quantity', () => {
    const total = Money.of('312.50', 'TRY').times('120');
    expect(total.amount.toString()).toBe('37500');
  });

  it('throws on currency mismatch', () => {
    expect(() => Money.of('1', 'USD').plus(Money.of('1', 'TRY'))).toThrow('Currency mismatch');
  });

  it('compares amounts', () => {
    expect(Money.of('10', 'EUR').gt(Money.of('5', 'EUR'))).toBe(true);
    expect(Money.zero('EUR').isZero()).toBe(true);
    expect(Money.of('-1', 'EUR').isNegative()).toBe(true);
  });

  it('equals only when currency and amount match', () => {
    expect(Money.of('5.00', 'USD').equals(Money.of('5', 'USD'))).toBe(true);
    expect(Money.of('5', 'USD').equals(Money.of('5', 'TRY'))).toBe(false);
  });
});
