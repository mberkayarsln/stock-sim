import { Injectable, Logger } from '@nestjs/common';
import { OptionType, Prisma } from '@prisma/client';
import { AppConfig } from '../../config/app-config';
import { OptionChainRow, OptionContractInfo, OptionQuote, markOf } from './option-types';

const QUOTE_BATCH = 100;
const CHAIN_PAGE = 1000;
const CONTRACT_PAGE = 10000;

interface RawQuote {
  ap?: number;
  bp?: number;
  as?: number;
  bs?: number;
  t?: string;
}

export interface RawSnapshot {
  latestQuote?: RawQuote;
  latestTrade?: { p?: number };
  dailyBar?: { h?: number; l?: number; v?: number };
  prevDailyBar?: { c?: number };
  greeks?: { delta?: number; gamma?: number; theta?: number; vega?: number };
  impliedVolatility?: number;
}

interface RawContract {
  symbol: string;
  underlying_symbol: string;
  expiration_date: string;
  type: 'call' | 'put';
  strike_price: string;
  multiplier: string;
  open_interest?: string | null;
}

const decimalOrNull = (value: number | undefined): Prisma.Decimal | null =>
  value === undefined || value === null ? null : new Prisma.Decimal(String(value));

export function toChainRow(symbol: string, contract: Pick<OptionChainRow, 'strike' | 'type' | 'expiration'>, raw: RawSnapshot): OptionChainRow {
  const bid = decimalOrNull(raw.latestQuote?.bp);
  const ask = decimalOrNull(raw.latestQuote?.ap);
  return {
    symbol,
    ...contract,
    bid,
    ask,
    mark: markOf(bid, ask),
    last: decimalOrNull(raw.latestTrade?.p),
    previousClose: decimalOrNull(raw.prevDailyBar?.c),
    delta: raw.greeks?.delta ?? null,
    impliedVolatility: raw.impliedVolatility ?? null,
    quoteAt: raw.latestQuote?.t ? new Date(raw.latestQuote.t) : null,
  };
}

export function toContract(raw: RawContract): OptionContractInfo {
  return {
    symbol: raw.symbol,
    underlying: raw.underlying_symbol,
    expiration: raw.expiration_date,
    type: raw.type === 'call' ? OptionType.CALL : OptionType.PUT,
    strike: new Prisma.Decimal(raw.strike_price),
    multiplier: Number(raw.multiplier) || 100,
    openInterest: raw.open_interest ? Number(raw.open_interest) : null,
  };
}

@Injectable()
export class AlpacaOptionsClient {
  private readonly logger = new Logger(AlpacaOptionsClient.name);

  constructor(private readonly config: AppConfig) {}

  private get headers(): Record<string, string> {
    return { 'APCA-API-KEY-ID': this.config.ALPACA_KEY_ID, 'APCA-API-SECRET-KEY': this.config.ALPACA_SECRET_KEY };
  }

  private async get<T>(url: string): Promise<T | null> {
    const response = await fetch(url, { headers: this.headers });
    if (!response.ok) {
      this.logger.warn(`Options request failed (${response.status}): ${url.split('?')[0]}`);
      return null;
    }
    return (await response.json()) as T;
  }

  async listContracts(underlying: string, fromDate: string): Promise<OptionContractInfo[]> {
    const contracts: OptionContractInfo[] = [];
    let pageToken: string | undefined;
    do {
      const params = new URLSearchParams({ underlying_symbols: underlying, expiration_date_gte: fromDate, status: 'active', limit: String(CONTRACT_PAGE) });
      if (pageToken) params.set('page_token', pageToken);
      const body = await this.get<{ option_contracts?: RawContract[]; next_page_token?: string | null }>(
        `${this.config.ALPACA_TRADING_URL}/v2/options/contracts?${params.toString()}`,
      );
      if (!body) break;
      contracts.push(...(body.option_contracts ?? []).map(toContract));
      pageToken = body.next_page_token ?? undefined;
    } while (pageToken);
    return contracts;
  }

  async getContract(symbol: string): Promise<OptionContractInfo | null> {
    const body = await this.get<RawContract>(`${this.config.ALPACA_TRADING_URL}/v2/options/contracts/${encodeURIComponent(symbol)}`);
    return body ? toContract(body) : null;
  }

  async getChain(underlying: string, expiration: string, type: OptionType): Promise<Map<string, RawSnapshot>> {
    const snapshots = new Map<string, RawSnapshot>();
    let pageToken: string | undefined;
    do {
      const params = new URLSearchParams({
        feed: this.config.ALPACA_OPTIONS_FEED,
        expiration_date: expiration,
        type: type === OptionType.CALL ? 'call' : 'put',
        limit: String(CHAIN_PAGE),
      });
      if (pageToken) params.set('page_token', pageToken);
      const body = await this.get<{ snapshots?: Record<string, RawSnapshot>; next_page_token?: string | null }>(
        `${this.config.ALPACA_DATA_URL}/v1beta1/options/snapshots/${encodeURIComponent(underlying)}?${params.toString()}`,
      );
      if (!body) break;
      for (const [symbol, snapshot] of Object.entries(body.snapshots ?? {})) snapshots.set(symbol, snapshot);
      pageToken = body.next_page_token ?? undefined;
    } while (pageToken);
    return snapshots;
  }

  async getSnapshot(symbol: string): Promise<RawSnapshot | null> {
    const params = new URLSearchParams({ symbols: symbol, feed: this.config.ALPACA_OPTIONS_FEED });
    const body = await this.get<{ snapshots?: Record<string, RawSnapshot> }>(`${this.config.ALPACA_DATA_URL}/v1beta1/options/snapshots?${params.toString()}`);
    return body?.snapshots?.[symbol] ?? null;
  }

  async getLatestQuotes(symbols: string[]): Promise<OptionQuote[]> {
    const quotes: OptionQuote[] = [];
    for (let i = 0; i < symbols.length; i += QUOTE_BATCH) {
      const params = new URLSearchParams({ symbols: symbols.slice(i, i + QUOTE_BATCH).join(','), feed: this.config.ALPACA_OPTIONS_FEED });
      const body = await this.get<{ quotes?: Record<string, RawQuote> }>(`${this.config.ALPACA_DATA_URL}/v1beta1/options/quotes/latest?${params.toString()}`);
      for (const [symbol, raw] of Object.entries(body?.quotes ?? {})) {
        if (!raw.t) continue;
        const bid = new Prisma.Decimal(String(raw.bp ?? 0));
        const ask = new Prisma.Decimal(String(raw.ap ?? 0));
        quotes.push({ symbol, bid, ask, mark: markOf(bid, ask), at: new Date(raw.t) });
      }
    }
    return quotes;
  }
}
