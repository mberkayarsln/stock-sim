import { Instrument as InstrumentRow } from '@prisma/client';

export interface InstrumentView {
  id: string;
  exchange: string;
  symbol: string;
  name: string;
  type: string;
  currency: string;
}

export function toInstrumentView(row: InstrumentRow): InstrumentView {
  return {
    id: row.id,
    exchange: row.exchange,
    symbol: row.symbol,
    name: row.name,
    type: row.type,
    currency: row.currency,
  };
}
