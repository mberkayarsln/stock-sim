import { OptionType } from '@prisma/client';
import { OptionChain, OptionChainRow, OptionDetail } from '../marketdata/options/option-types';

export interface OptionChainRowView {
  symbol: string;
  strike: string;
  bid: string | null;
  ask: string | null;
  mark: string | null;
  last: string | null;
  previousClose: string | null;
  delta: number | null;
  impliedVolatility: number | null;
  quoteAt: string | null;
}

export interface OptionChainView {
  underlying: string;
  expiration: string;
  type: OptionType;
  underlyingPrice: string | null;
  feed: 'indicative' | 'opra';
  rows: OptionChainRowView[];
}

export interface OptionDetailView extends OptionChainRowView {
  underlying: string;
  expiration: string;
  type: OptionType;
  multiplier: number;
  bidSize: number | null;
  askSize: number | null;
  high: string | null;
  low: string | null;
  volume: number | null;
  openInterest: number | null;
  gamma: number | null;
  theta: number | null;
  vega: number | null;
  underlyingPrice: string | null;
  feed: 'indicative' | 'opra';
}

const str = (value: { toString(): string } | null): string | null => (value === null ? null : value.toString());

function toRowView(row: OptionChainRow): OptionChainRowView {
  return {
    symbol: row.symbol,
    strike: row.strike.toString(),
    bid: str(row.bid),
    ask: str(row.ask),
    mark: str(row.mark),
    last: str(row.last),
    previousClose: str(row.previousClose),
    delta: row.delta,
    impliedVolatility: row.impliedVolatility,
    quoteAt: row.quoteAt ? row.quoteAt.toISOString() : null,
  };
}

export function toDetailView(detail: OptionDetail, feed: 'indicative' | 'opra'): OptionDetailView {
  return {
    ...toRowView(detail),
    underlying: detail.underlying,
    expiration: detail.expiration,
    type: detail.type,
    multiplier: detail.multiplier,
    bidSize: detail.bidSize,
    askSize: detail.askSize,
    high: str(detail.high),
    low: str(detail.low),
    volume: detail.volume,
    openInterest: detail.openInterest,
    gamma: detail.gamma,
    theta: detail.theta,
    vega: detail.vega,
    underlyingPrice: str(detail.underlyingPrice),
    feed,
  };
}

export function toChainView(chain: OptionChain, feed: 'indicative' | 'opra'): OptionChainView {
  return {
    underlying: chain.underlying,
    expiration: chain.expiration,
    type: chain.type,
    underlyingPrice: str(chain.underlyingPrice),
    feed,
    rows: chain.rows.map(toRowView),
  };
}
