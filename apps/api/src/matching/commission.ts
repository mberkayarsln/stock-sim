import { Decimal } from 'decimal.js';

export function computeCommission(
  notional: Decimal,
  rate: Decimal,
): Decimal {
  return notional.times(rate);
}

export function blockedCash(
  limitPrice: Decimal,
  quantity: Decimal,
  rate: Decimal,
): Decimal {
  const notional = limitPrice.times(quantity);
  return notional.plus(computeCommission(notional, rate));
}
