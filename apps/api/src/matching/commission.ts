import { Prisma } from '@prisma/client';

export function commissionFor(notional: Prisma.Decimal, rate: Prisma.Decimal): Prisma.Decimal {
  return notional.times(rate);
}
