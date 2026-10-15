import { Currency, InstrumentType, OptionType } from '@prisma/client';

export interface OptionTerms {
  underlying: string;
  expiration: string;
  strike: string;
  type: OptionType;
}

export interface InstrumentView {
  id: string;
  exchange: string;
  symbol: string;
  mic: string;
  type: InstrumentType;
  currency: Currency;
  name: string;
  multiplier: number;
  option: OptionTerms | null;
}
