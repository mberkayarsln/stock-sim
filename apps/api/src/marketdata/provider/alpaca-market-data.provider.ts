import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Decimal } from 'decimal.js';
import { SymbolId } from '../../instrument/domain/symbol-id';
import {
  Candle,
  MarketDataProvider,
  Quote,
  QuoteListener,
  Unsubscribe,
} from './market-data-provider.interface';
import {
  AlpacaBarsResponse,
  AlpacaLatestTradeResponse,
  AlpacaLatestTradesResponse,
} from './alpaca.types';
import { QuotePoller } from './quote-poller';

@Injectable()
export class AlpacaMarketDataProvider
  implements MarketDataProvider, OnModuleDestroy
{
  private readonly logger = new Logger(AlpacaMarketDataProvider.name);
  private readonly baseUrl: string;
  private readonly feed: string;
  private readonly headers: Record<string, string>;
  private readonly poller: QuotePoller;

  constructor(config: ConfigService) {
    this.baseUrl = config.getOrThrow<string>('ALPACA_DATA_URL');
    this.feed = config.getOrThrow<string>('ALPACA_FEED');
    this.headers = {
      'APCA-API-KEY-ID': config.getOrThrow<string>('ALPACA_KEY_ID'),
      'APCA-API-SECRET-KEY': config.getOrThrow<string>('ALPACA_SECRET_KEY'),
    };
    this.poller = new QuotePoller(
      (symbolId) => this.getQuote(symbolId),
      config.getOrThrow<number>('ALPACA_POLL_MS'),
      (symbolId, error) =>
        this.logger.warn(
          `Poll failed for ${symbolId.key}: ${String(error)}`,
        ),
    );
  }

  onModuleDestroy(): void {
    this.poller.stop();
  }

  async getQuote(symbolId: SymbolId): Promise<Quote> {
    const url = `${this.baseUrl}/v2/stocks/${encodeURIComponent(
      symbolId.symbol,
    )}/trades/latest?feed=${this.feed}`;
    const data = await this.get<AlpacaLatestTradeResponse>(url);
    return {
      symbolId,
      price: new Decimal(String(data.trade.p)),
      at: new Date(data.trade.t),
    };
  }

  async getQuotes(symbolIds: SymbolId[]): Promise<Map<string, Quote>> {
    const result = new Map<string, Quote>();
    if (symbolIds.length === 0) {
      return result;
    }
    const bySymbol = new Map<string, SymbolId>();
    symbolIds.forEach((s) => bySymbol.set(s.symbol, s));

    const symbols = [...bySymbol.keys()].map((s) => encodeURIComponent(s));
    const url = `${this.baseUrl}/v2/stocks/trades/latest?symbols=${symbols.join(
      ',',
    )}&feed=${this.feed}`;
    const data = await this.get<AlpacaLatestTradesResponse>(url);

    for (const [symbol, trade] of Object.entries(data.trades ?? {})) {
      const symbolId = bySymbol.get(symbol);
      if (!symbolId) {
        continue;
      }
      result.set(symbolId.key, {
        symbolId,
        price: new Decimal(String(trade.p)),
        at: new Date(trade.t),
      });
    }
    return result;
  }

  async getCandles(
    symbolId: SymbolId,
    from: Date,
    to: Date,
    timeframe = '1Day',
  ): Promise<Candle[]> {
    const params = new URLSearchParams({
      timeframe,
      start: from.toISOString(),
      end: to.toISOString(),
      feed: this.feed,
      limit: '10000',
    });
    const url = `${this.baseUrl}/v2/stocks/${encodeURIComponent(
      symbolId.symbol,
    )}/bars?${params.toString()}`;
    const data = await this.get<AlpacaBarsResponse>(url);
    return (data.bars ?? []).map((bar) => ({
      symbolId,
      open: new Decimal(String(bar.o)),
      high: new Decimal(String(bar.h)),
      low: new Decimal(String(bar.l)),
      close: new Decimal(String(bar.c)),
      volume: new Decimal(String(bar.v)),
      at: new Date(bar.t),
    }));
  }

  subscribe(symbolId: SymbolId, listener: QuoteListener): Unsubscribe {
    return this.poller.subscribe(symbolId, listener);
  }

  private async get<T>(url: string): Promise<T> {
    const response = await fetch(url, { headers: this.headers });
    if (!response.ok) {
      const body = await response.text();
      throw new Error(
        `Alpaca request failed ${response.status}: ${body.slice(0, 200)}`,
      );
    }
    return (await response.json()) as T;
  }
}
