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
  AlpacaHistoricalTradesResponse,
} from './alpaca.types';
import { QuotePoller } from './quote-poller';

@Injectable()
export class AlpacaMarketDataProvider
  implements MarketDataProvider, OnModuleDestroy
{
  private readonly logger = new Logger(AlpacaMarketDataProvider.name);
  private readonly baseUrl: string;
  private readonly feed: string;
  private readonly delayMs: number;
  private readonly headers: Record<string, string>;
  private readonly poller: QuotePoller;

  constructor(config: ConfigService) {
    this.baseUrl = config.getOrThrow<string>('ALPACA_DATA_URL');
    this.feed = config.getOrThrow<string>('ALPACA_FEED');
    this.delayMs = config.getOrThrow<number>('ALPACA_SIP_DELAY_MS');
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
    const end = new Date(Date.now() - this.delayMs).toISOString();
    const params = new URLSearchParams({
      feed: this.feed,
      end,
      limit: '1',
      sort: 'desc',
    });
    const url = `${this.baseUrl}/v2/stocks/${encodeURIComponent(
      symbolId.symbol,
    )}/trades?${params.toString()}`;
    const data = await this.get<AlpacaHistoricalTradesResponse>(url);
    const trade = data.trades?.[0];
    if (!trade) {
      throw new Error(`No delayed trade for ${symbolId.key}`);
    }
    return {
      symbolId,
      price: new Decimal(String(trade.p)),
      at: new Date(trade.t),
    };
  }

  async getQuotes(symbolIds: SymbolId[]): Promise<Map<string, Quote>> {
    const result = new Map<string, Quote>();
    await Promise.all(
      symbolIds.map(async (symbolId) => {
        try {
          result.set(symbolId.key, await this.getQuote(symbolId));
        } catch (error) {
          this.logger.warn(
            `Quote failed for ${symbolId.key}: ${String(error)}`,
          );
        }
      }),
    );
    return result;
  }

  async getCandles(
    symbolId: SymbolId,
    from: Date,
    to: Date,
    timeframe = '1Day',
  ): Promise<Candle[]> {
    const cappedTo = new Date(
      Math.min(to.getTime(), Date.now() - this.delayMs),
    );
    if (cappedTo.getTime() <= from.getTime()) {
      return [];
    }
    const params = new URLSearchParams({
      timeframe,
      start: from.toISOString(),
      end: cappedTo.toISOString(),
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
