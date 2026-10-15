import { Injectable } from '@nestjs/common';
import { OptionType, Prisma } from '@prisma/client';
import { MarketQuoteService } from '../market-quote.service';
import { AlpacaOptionsClient, toChainRow } from './alpaca-options.client';
import { parseOcc } from './occ-symbol';
import { OptionQuoteCache } from './option-quote-cache';
import { OptionChain, OptionChainRow, OptionContractInfo, OptionDetail, OptionQuote } from './option-types';

export const STRIKES_EACH_SIDE = 10;
const EXPIRATIONS_TTL_MS = 10 * 60_000;
const CHAIN_TTL_MS = 8_000;
const QUOTE_TTL_MS = 5_000;
const CONTRACT_TTL_MS = 60 * 60_000;
const DETAIL_TTL_MS = 4_000;

interface Cached<T> {
  value: T;
  until: number;
}

export function windowAround(rows: OptionChainRow[], price: Prisma.Decimal | null, each = STRIKES_EACH_SIDE): OptionChainRow[] {
  const sorted = [...rows].sort((a, b) => a.strike.comparedTo(b.strike));
  if (!price || sorted.length <= each * 2) return sorted;
  let nearest = 0;
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].strike.minus(price).abs().lessThan(sorted[nearest].strike.minus(price).abs())) nearest = i;
  }
  const start = Math.max(0, Math.min(nearest - each, sorted.length - each * 2));
  return sorted.slice(start, start + each * 2);
}

@Injectable()
export class OptionMarketService {
  private readonly cache = new Map<string, Cached<unknown>>();

  constructor(
    private readonly client: AlpacaOptionsClient,
    private readonly stocks: MarketQuoteService,
    private readonly live: OptionQuoteCache,
  ) {}

  private withLive<T extends OptionChainRow>(row: T): T {
    const quote = this.live.get(row.symbol);
    if (!quote || (row.quoteAt && row.quoteAt.getTime() >= quote.at.getTime())) return row;
    return { ...row, bid: quote.bid, ask: quote.ask, mark: quote.mark, quoteAt: quote.at };
  }

  private async cached<T>(key: string, ttlMs: number, load: () => Promise<T>, now = Date.now()): Promise<T> {
    const hit = this.cache.get(key) as Cached<T> | undefined;
    if (hit && hit.until > now) return hit.value;
    const value = await load();
    this.cache.set(key, { value, until: now + ttlMs });
    return value;
  }

  async expirations(underlying: string, today: string): Promise<string[]> {
    const symbol = underlying.toUpperCase();
    return this.cached(`exp:${symbol}:${today}`, EXPIRATIONS_TTL_MS, async () => {
      const contracts = await this.client.listContracts(symbol, today);
      return [...new Set(contracts.map((c) => c.expiration))].sort();
    });
  }

  async chain(underlying: string, expiration: string, type: OptionType): Promise<OptionChain> {
    const symbol = underlying.toUpperCase();
    const [snapshots, quote] = await Promise.all([
      this.cached(`chain:${symbol}:${expiration}:${type}`, CHAIN_TTL_MS, () => this.client.getChain(symbol, expiration, type)),
      this.stocks.getQuote(symbol),
    ]);
    const rows: OptionChainRow[] = [];
    for (const [occ, raw] of snapshots) {
      const parts = parseOcc(occ);
      if (!parts || parts.expiration !== expiration || parts.type !== type) continue;
      rows.push(this.withLive(toChainRow(occ, { strike: parts.strike, type: parts.type, expiration: parts.expiration }, raw)));
    }
    const underlyingPrice = quote?.price ?? null;
    return { underlying: symbol, expiration, type, underlyingPrice, rows: windowAround(rows, underlyingPrice) };
  }

  async contract(occ: string): Promise<OptionContractInfo | null> {
    const symbol = occ.toUpperCase();
    if (!parseOcc(symbol)) return null;
    return this.cached(`contract:${symbol}`, CONTRACT_TTL_MS, () => this.client.getContract(symbol));
  }

  async detail(occ: string): Promise<OptionDetail | null> {
    const symbol = occ.toUpperCase();
    const parts = parseOcc(symbol);
    if (!parts) return null;
    const [contract, snapshot, quote] = await Promise.all([
      this.contract(symbol),
      this.cached(`detail:${symbol}`, DETAIL_TTL_MS, () => this.client.getSnapshot(symbol)),
      this.stocks.getQuote(parts.underlying),
    ]);
    if (!contract) return null;
    const snapshotRow = toChainRow(symbol, { strike: parts.strike, type: parts.type, expiration: parts.expiration }, snapshot ?? {});
    const row = this.withLive(snapshotRow);
    const liveQuote = row === snapshotRow ? null : this.live.get(symbol);
    const decimal = (value: number | undefined) => (value === undefined ? null : new Prisma.Decimal(String(value)));
    return {
      ...row,
      underlying: parts.underlying,
      multiplier: contract.multiplier,
      bidSize: liveQuote?.bidSize ?? snapshot?.latestQuote?.bs ?? null,
      askSize: liveQuote?.askSize ?? snapshot?.latestQuote?.as ?? null,
      high: decimal(snapshot?.dailyBar?.h),
      low: decimal(snapshot?.dailyBar?.l),
      volume: snapshot?.dailyBar?.v ?? null,
      openInterest: contract.openInterest ?? null,
      gamma: snapshot?.greeks?.gamma ?? null,
      theta: snapshot?.greeks?.theta ?? null,
      vega: snapshot?.greeks?.vega ?? null,
      underlyingPrice: quote?.price ?? null,
    };
  }

  async quotes(symbols: string[]): Promise<OptionQuote[]> {
    const unique = [...new Set(symbols.map((s) => s.toUpperCase()))].sort();
    if (unique.length === 0) return [];
    const live: OptionQuote[] = [];
    const missing: string[] = [];
    for (const symbol of unique) {
      const quote = this.live.get(symbol);
      if (quote) live.push(quote);
      else missing.push(symbol);
    }
    if (missing.length === 0) return live;
    const fetched = await this.cached(`quotes:${missing.join(',')}`, QUOTE_TTL_MS, () => this.client.getLatestQuotes(missing));
    return [...live, ...fetched];
  }
}
