import { LiveOptionQuote } from '@/ws/price-store';

interface QuoteFields {
  bid: string | null;
  ask: string | null;
  mark: string | null;
  quoteAt: string | null;
}

export function withLiveQuote<T extends QuoteFields>(row: T, live: LiveOptionQuote | undefined): T {
  if (!live || (row.quoteAt && Date.parse(row.quoteAt) >= Date.parse(live.at))) return row;
  const sizes = 'bidSize' in row ? { bidSize: live.bidSize, askSize: live.askSize } : {};
  return { ...row, bid: live.bid, ask: live.ask, mark: live.mark, quoteAt: live.at, ...sizes };
}
