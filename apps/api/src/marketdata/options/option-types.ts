import { OptionType, Prisma } from '@prisma/client';

export interface OptionContractInfo {
  symbol: string;
  underlying: string;
  expiration: string;
  type: OptionType;
  strike: Prisma.Decimal;
  multiplier: number;
  openInterest?: number | null;
}

export interface OptionQuote {
  symbol: string;
  bid: Prisma.Decimal;
  ask: Prisma.Decimal;
  mark: Prisma.Decimal | null;
  at: Date;
  bidSize?: number;
  askSize?: number;
}

export interface OptionChainRow {
  symbol: string;
  strike: Prisma.Decimal;
  type: OptionType;
  expiration: string;
  bid: Prisma.Decimal | null;
  ask: Prisma.Decimal | null;
  mark: Prisma.Decimal | null;
  last: Prisma.Decimal | null;
  previousClose: Prisma.Decimal | null;
  delta: number | null;
  impliedVolatility: number | null;
  quoteAt: Date | null;
}

export interface OptionDetail extends OptionChainRow {
  underlying: string;
  multiplier: number;
  bidSize: number | null;
  askSize: number | null;
  high: Prisma.Decimal | null;
  low: Prisma.Decimal | null;
  volume: number | null;
  openInterest: number | null;
  gamma: number | null;
  theta: number | null;
  vega: number | null;
  underlyingPrice: Prisma.Decimal | null;
}

export interface OptionChain {
  underlying: string;
  expiration: string;
  type: OptionType;
  underlyingPrice: Prisma.Decimal | null;
  rows: OptionChainRow[];
}

export function markOf(bid: Prisma.Decimal | null, ask: Prisma.Decimal | null): Prisma.Decimal | null {
  const hasBid = bid !== null && bid.greaterThan(0);
  const hasAsk = ask !== null && ask.greaterThan(0);
  if (hasBid && hasAsk) return bid!.plus(ask!).dividedBy(2);
  if (hasAsk) return ask;
  if (hasBid) return bid;
  return null;
}
