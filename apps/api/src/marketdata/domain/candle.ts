import { Prisma } from '@prisma/client';

export interface Candle {
  t: Date;
  o: Prisma.Decimal;
  h: Prisma.Decimal;
  l: Prisma.Decimal;
  c: Prisma.Decimal;
  v: Prisma.Decimal;
}
