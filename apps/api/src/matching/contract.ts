import { Currency } from '@prisma/client';

export interface Contract {
  currency: Currency;
  multiplier: number;
}

export function contractOf(instrument: { currency: Currency; multiplier: number }): Contract {
  return { currency: instrument.currency, multiplier: instrument.multiplier };
}
