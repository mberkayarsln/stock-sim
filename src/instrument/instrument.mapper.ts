import { Instrument as InstrumentRow } from '@prisma/client';
import { Currency } from '../common/money/currency.enum';
import { Instrument } from './domain/instrument';
import { InstrumentType } from './domain/instrument-type.enum';
import { SymbolId } from './domain/symbol-id';
import { Stock } from './domain/stock';
import { Etf } from './domain/etf';
import { Fund } from './domain/fund';

export interface InstrumentSpec {
  symbolId: SymbolId;
  type: InstrumentType;
  currency: Currency;
  name: string;
}

export function toDomain(row: InstrumentRow): Instrument {
  const symbolId = SymbolId.of(row.exchange, row.symbol);
  const currency = row.currency as unknown as Currency;
  const type = row.type as unknown as InstrumentType;

  switch (type) {
    case InstrumentType.STOCK:
      return new Stock(row.id, symbolId, row.name, currency);
    case InstrumentType.ETF:
      return new Etf(row.id, symbolId, row.name, currency);
    case InstrumentType.FUND:
      return new Fund(row.id, symbolId, row.name, currency);
    default:
      throw new Error(`Unknown instrument type: ${String(type)}`);
  }
}

export function toPersistence(spec: InstrumentSpec) {
  return {
    exchange: spec.symbolId.exchange,
    symbol: spec.symbolId.symbol,
    type: spec.type,
    currency: spec.currency,
    name: spec.name,
  };
}
