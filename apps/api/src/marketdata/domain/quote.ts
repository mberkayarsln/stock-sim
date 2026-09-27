import { Prisma } from '@prisma/client';

export interface Quote {
  symbol: string;
  price: Prisma.Decimal;
  at: Date;
}
