import { Currency, InstrumentType } from '@prisma/client';

export interface InstrumentView {
  id: string;
  exchange: string;
  symbol: string;
  mic: string;
  type: InstrumentType;
  currency: Currency;
  name: string;
  multiplier: number;
}
