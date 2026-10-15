import { Currency, InstrumentType } from '@prisma/client';

export interface Contract {
  type: InstrumentType;
  currency: Currency;
  multiplier: number;
}

export function contractOf(instrument: { type: InstrumentType; currency: Currency; multiplier: number }): Contract {
  return { type: instrument.type, currency: instrument.currency, multiplier: instrument.multiplier };
}
