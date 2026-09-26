import { Instrument as InstrumentRow } from '@prisma/client';
import { QuoteChange } from '../marketdata/quote/market-quote.service';

export interface InstrumentView {
  id: string;
  exchange: string;
  symbol: string;
  name: string;
  type: string;
  currency: string;
}

export interface QuotedInstrumentView extends InstrumentView {
  lastPrice: string | null;
  lastPriceAt: string | null;
  change: string | null;
  changePercent: string | null;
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

export function quoteFields(qc: QuoteChange | null) {
  return {
    lastPrice: qc ? qc.price.toString() : null,
    lastPriceAt: qc ? qc.at.toISOString() : null,
    change: qc?.change ? qc.change.toString() : null,
    changePercent: qc?.changePercent ? qc.changePercent.toString() : null,
  };
}

export function toQuotedInstrumentView(
  row: InstrumentRow,
  qc: QuoteChange | null,
): QuotedInstrumentView {
  return { ...toInstrumentView(row), ...quoteFields(qc) };
}
