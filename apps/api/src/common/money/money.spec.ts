import { Decimal } from 'decimal.js';
import { Money, CurrencyMismatchError } from './money';
import { Currency } from './currency.enum';

describe('Money', () => {
  it('constructs from string without float error', () => {
    const m = Money.of('0.1', Currency.USD);
    expect(m.plus(Money.of('0.2', Currency.USD)).amount.toString()).toBe(
      '0.3',
    );
  });

  it('exposes amount as Decimal', () => {
    expect(Money.of('5', Currency.USD).amount).toBeInstanceOf(Decimal);
  });

  it('creates zero', () => {
    expect(Money.zero(Currency.TRY).isZero()).toBe(true);
  });

  describe('arithmetic', () => {
    it('adds same currency', () => {
      expect(
        Money.of('10.5', Currency.USD)
          .plus(Money.of('4.5', Currency.USD))
          .amount.toString(),
      ).toBe('15');
    });

    it('subtracts same currency', () => {
      expect(
        Money.of('10', Currency.USD)
          .minus(Money.of('3', Currency.USD))
          .amount.toString(),
      ).toBe('7');
    });

    it('multiplies by scalar (price * quantity)', () => {
      expect(
        Money.of('12.34', Currency.USD).times('3').amount.toString(),
      ).toBe('37.02');
    });

    it('negates', () => {
      expect(Money.of('5', Currency.USD).negated().amount.toString()).toBe(
        '-5',
      );
    });
  });

  describe('currency guard', () => {
    it('throws on plus with mismatched currency', () => {
      expect(() =>
        Money.of('1', Currency.USD).plus(Money.of('1', Currency.TRY)),
      ).toThrow(CurrencyMismatchError);
    });

    it('throws on minus with mismatched currency', () => {
      expect(() =>
        Money.of('1', Currency.USD).minus(Money.of('1', Currency.EUR)),
      ).toThrow(CurrencyMismatchError);
    });

    it('throws on compare with mismatched currency', () => {
      expect(() =>
        Money.of('1', Currency.USD).compareTo(Money.of('1', Currency.TRY)),
      ).toThrow(CurrencyMismatchError);
    });
  });

  describe('equality and comparison', () => {
    it('equals same amount and currency', () => {
      expect(
        Money.of('9.00', Currency.USD).equals(Money.of('9', Currency.USD)),
      ).toBe(true);
    });

    it('not equal across currencies', () => {
      expect(
        Money.of('9', Currency.USD).equals(Money.of('9', Currency.TRY)),
      ).toBe(false);
    });

    it('compares ordering', () => {
      const a = Money.of('10', Currency.USD);
      const b = Money.of('20', Currency.USD);
      expect(a.lessThan(b)).toBe(true);
      expect(b.greaterThan(a)).toBe(true);
      expect(a.lessThanOrEqual(Money.of('10', Currency.USD))).toBe(true);
      expect(a.greaterThanOrEqual(Money.of('10', Currency.USD))).toBe(true);
    });
  });

  describe('predicates', () => {
    it('detects negative and positive', () => {
      expect(Money.of('-1', Currency.USD).isNegative()).toBe(true);
      expect(Money.of('1', Currency.USD).isPositive()).toBe(true);
      expect(Money.zero(Currency.USD).isPositive()).toBe(false);
    });
  });

  it('formats via toString', () => {
    expect(Money.of('42.5', Currency.USD).toString()).toBe('42.5 USD');
  });
});
