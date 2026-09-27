import { OrderSide, Prisma } from '@prisma/client';

export function limitFillPrice(
  side: OrderSide,
  tickPrice: Prisma.Decimal,
  limitPrice: Prisma.Decimal,
): Prisma.Decimal | null {
  if (side === OrderSide.BUY) {
    return tickPrice.lessThanOrEqualTo(limitPrice) ? tickPrice : null;
  }
  return tickPrice.greaterThanOrEqualTo(limitPrice) ? tickPrice : null;
}
