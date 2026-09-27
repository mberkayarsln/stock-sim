import { Prisma } from '@prisma/client';
import { D } from '../../common/prisma/decimal';

export function newAverageCost(
  oldQuantity: Prisma.Decimal,
  oldAvgCost: Prisma.Decimal,
  fillQuantity: Prisma.Decimal,
  fillPrice: Prisma.Decimal,
): Prisma.Decimal {
  const totalQuantity = oldQuantity.plus(fillQuantity);
  if (totalQuantity.isZero()) {
    return D(0);
  }
  return oldQuantity.times(oldAvgCost).plus(fillQuantity.times(fillPrice)).dividedBy(totalQuantity);
}

export function realizedPnl(
  fillPrice: Prisma.Decimal,
  avgCost: Prisma.Decimal,
  quantity: Prisma.Decimal,
  commission: Prisma.Decimal,
): Prisma.Decimal {
  return fillPrice.minus(avgCost).times(quantity).minus(commission);
}
