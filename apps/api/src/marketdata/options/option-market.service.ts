import { Injectable } from '@nestjs/common';
import { OptionType, Prisma } from '@prisma/client';
import { MarketQuoteService } from '../market-quote.service';
import { AlpacaOptionsClient, toChainRow } from './alpaca-options.client';
import { parseOcc } from './occ-symbol';
import { OptionChain, OptionChainRow, OptionContractInfo, OptionQuote } from './option-types';

export const STRIKES_EACH_SIDE = 10;
const EXPIRATIONS_TTL_MS = 10 * 60_000;
const CHAIN_TTL_MS = 30_000;
const QUOTE_TTL_MS = 15_000;
const CONTRACT_TTL_MS = 60 * 60_000;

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
  ) {}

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
      rows.push(toChainRow(occ, { strike: parts.strike, type: parts.type, expiration: parts.expiration }, raw));
    }
    const underlyingPrice = quote?.price ?? null;
    return { underlying: symbol, expiration, type, underlyingPrice, rows: windowAround(rows, underlyingPrice) };
  }

  async contract(occ: string): Promise<OptionContractInfo | null> {
    const symbol = occ.toUpperCase();
    if (!parseOcc(symbol)) return null;
    return this.cached(`contract:${symbol}`, CONTRACT_TTL_MS, () => this.client.getContract(symbol));
  }

  async quotes(symbols: string[]): Promise<OptionQuote[]> {
    const unique = [...new Set(symbols.map((s) => s.toUpperCase()))].sort();
    if (unique.length === 0) return [];
    return this.cached(`quotes:${unique.join(',')}`, QUOTE_TTL_MS, () => this.client.getLatestQuotes(unique));
  }
}
