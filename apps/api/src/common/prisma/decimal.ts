import { Prisma } from '@prisma/client';
import { Decimal } from 'decimal.js';

export function toDecimal(value: Prisma.Decimal): Decimal {
  return new Decimal(value.toString());
}

export function toPrismaDecimal(value: Decimal): Prisma.Decimal {
  return new Prisma.Decimal(value.toString());
}
