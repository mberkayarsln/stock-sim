import { Decimal } from 'decimal.js';

export function newAvgCost(
  oldQuantity: Decimal,
  oldAvgCost: Decimal,
  fillQuantity: Decimal,
  fillPrice: Decimal,
): Decimal {
  const totalQuantity = oldQuantity.plus(fillQuantity);
  if (totalQuantity.isZero()) {
    return new Decimal(0);
  }
  return oldQuantity
    .times(oldAvgCost)
    .plus(fillQuantity.times(fillPrice))
    .div(totalQuantity);
}

export function realizedPnl(
  fillPrice: Decimal,
  avgCost: Decimal,
  soldQuantity: Decimal,
  commission: Decimal,
): Decimal {
  return fillPrice.minus(avgCost).times(soldQuantity).minus(commission);
}
