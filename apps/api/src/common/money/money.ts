import { Decimal } from 'decimal.js';
import { Currency } from './currency.enum';

export type DecimalInput = Decimal | string;
export type ScalarInput = Decimal | string;

export class CurrencyMismatchError extends Error {
  constructor(a: Currency, b: Currency) {
    super(`Currency mismatch: ${a} vs ${b}`);
    this.name = 'CurrencyMismatchError';
  }
}

export class Money {
  private constructor(
    private readonly _amount: Decimal,
    private readonly _currency: Currency,
  ) {}

  static of(amount: DecimalInput, currency: Currency): Money {
    return new Money(new Decimal(amount), currency);
  }

  static zero(currency: Currency): Money {
    return new Money(new Decimal(0), currency);
  }

  get amount(): Decimal {
    return this._amount;
  }

  get currency(): Currency {
    return this._currency;
  }

  plus(other: Money): Money {
    this.assertSameCurrency(other);
    return new Money(this._amount.plus(other._amount), this._currency);
  }

  minus(other: Money): Money {
    this.assertSameCurrency(other);
    return new Money(this._amount.minus(other._amount), this._currency);
  }

  times(scalar: ScalarInput): Money {
    return new Money(this._amount.times(new Decimal(scalar)), this._currency);
  }

  negated(): Money {
    return new Money(this._amount.negated(), this._currency);
  }

  equals(other: Money): boolean {
    return (
      this._currency === other._currency &&
      this._amount.equals(other._amount)
    );
  }

  compareTo(other: Money): number {
    this.assertSameCurrency(other);
    return this._amount.comparedTo(other._amount);
  }

  greaterThan(other: Money): boolean {
    return this.compareTo(other) > 0;
  }

  greaterThanOrEqual(other: Money): boolean {
    return this.compareTo(other) >= 0;
  }

  lessThan(other: Money): boolean {
    return this.compareTo(other) < 0;
  }

  lessThanOrEqual(other: Money): boolean {
    return this.compareTo(other) <= 0;
  }

  isZero(): boolean {
    return this._amount.isZero();
  }

  isNegative(): boolean {
    return this._amount.isNegative();
  }

  isPositive(): boolean {
    return this._amount.greaterThan(0);
  }

  toString(): string {
    return `${this._amount.toString()} ${this._currency}`;
  }

  private assertSameCurrency(other: Money): void {
    if (this._currency !== other._currency) {
      throw new CurrencyMismatchError(this._currency, other._currency);
    }
  }
}
