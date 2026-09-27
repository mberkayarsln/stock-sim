import { Prisma } from '@prisma/client';

export type DecimalValue = Prisma.Decimal.Value;

export const D = (value: DecimalValue): Prisma.Decimal => new Prisma.Decimal(value);

export const ZERO = new Prisma.Decimal(0);
