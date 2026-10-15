import { Instrument as InstrumentRow } from '@prisma/client';
import { Instrument } from './domain/instrument';
import { SymbolId } from './domain/symbol-id';
import { InstrumentView, OptionTerms } from './instrument.view';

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
    option: optionTermsOf(row),
  };
}

export function optionTermsOf(row: Pick<InstrumentRow, 'type' | 'underlyingSymbol' | 'expiration' | 'strike' | 'optionType'>): OptionTerms | null {
  return row.type === 'OPTION' && row.underlyingSymbol && row.expiration && row.strike && row.optionType
    ? { underlying: row.underlyingSymbol, expiration: row.expiration.toISOString().slice(0, 10), strike: row.strike.toString(), type: row.optionType }
    : null;
}
