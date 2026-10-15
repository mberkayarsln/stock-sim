import { Prisma } from '@prisma/client';

export function notionalOf(price: Prisma.Decimal, quantity: Prisma.Decimal, multiplier: number): Prisma.Decimal {
  return price.times(quantity).times(multiplier);
}
