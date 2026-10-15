import { Instrument as InstrumentRow } from '@prisma/client';
import { Instrument } from './domain/instrument';
import { SymbolId } from './domain/symbol-id';
import { InstrumentView } from './instrument.view';

export function toDomain(row: InstrumentRow): Instrument {
  return new Instrument({
    id: row.id,
    symbolId: SymbolId.of(row.exchange, row.symbol),
    type: row.type,
    currency: row.currency,
    name: row.name,
  });
}

export function toView(row: InstrumentRow): InstrumentView {
  const symbolId = SymbolId.of(row.exchange, row.symbol);
  return {
    id: row.id,
    exchange: symbolId.exchange,
    symbol: symbolId.symbol,
    mic: symbolId.mic,
    type: row.type,
    currency: row.currency,
    name: row.name,
    multiplier: row.multiplier,
  };
}
