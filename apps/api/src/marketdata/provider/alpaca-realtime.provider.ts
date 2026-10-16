import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AppConfig } from '../../config/app-config';
import { Candle } from '../domain/candle';
import { Quote } from '../domain/quote';
import { PriceCache } from '../price-cache';
import { MarketDataProvider } from './market-data-provider.interface';

interface AlpacaMessage {
  T: string;
  msg?: string;
  code?: number;
  S?: string;
  p?: number;
  t?: string;
}

const MAX_RECONNECT_DELAY_MS = 30000;
const INITIAL_RECONNECT_DELAY_MS = 1000;
const SYMBOL_LIMIT_EXCEEDED = 405;

@Injectable()
export class AlpacaRealtimeProvider implements MarketDataProvider, OnModuleDestroy {
  private readonly logger = new Logger(AlpacaRealtimeProvider.name);
  private ws?: WebSocket;
  private authenticated = false;
  private stopped = false;
  private reconnectDelay = INITIAL_RECONNECT_DELAY_MS;
  private reconnectTimer?: NodeJS.Timeout;
  private readonly wanted = new Set<string>();
  private readonly streaming = new Set<string>();

  constructor(
    private readonly config: AppConfig,
    private readonly cache: PriceCache,
  ) {}

  subscribe(symbols: string[]): void {
    symbols.forEach((s) => this.wanted.add(s.toUpperCase()));
    if (this.wanted.size === 0) {
      return;
    }
    this.ensureConnection();
    this.fillStream();
  }

  unsubscribe(symbols: string[]): void {
    const keys = symbols.map((s) => s.toUpperCase());
    keys.forEach((s) => this.wanted.delete(s));
    const drop = keys.filter((s) => this.streaming.delete(s));
    if (drop.length > 0 && this.authenticated) {
      this.send({ action: 'unsubscribe', trades: drop });
    }
    this.fillStream();
  }

  overflow(): string[] {
    return [...this.wanted].filter((s) => !this.streaming.has(s));
  }

  streamed(): string[] {
    return [...this.streaming];
  }

  async getSnapshot(symbol: string): Promise<Quote | null> {
    const sym = symbol.toUpperCase();
    const url = `${this.config.ALPACA_DATA_URL}/v2/stocks/${sym}/trades/latest?feed=${this.config.ALPACA_FEED}`;
    const response = await fetch(url, {
      headers: {
        'APCA-API-KEY-ID': this.config.ALPACA_KEY_ID,
        'APCA-API-SECRET-KEY': this.config.ALPACA_SECRET_KEY,
      },
    });
    if (!response.ok) {
      this.logger.warn(`Snapshot ${sym} failed (${response.status})`);
      return null;
    }
    const body = (await response.json()) as { trade?: { p: number; t: string } };
    if (!body.trade) {
      return null;
    }
    return { symbol: sym, price: new Prisma.Decimal(String(body.trade.p)), at: new Date(body.trade.t) };
  }

  async getSnapshots(symbols: string[]): Promise<Quote[]> {
    if (symbols.length === 0) {
      return [];
    }
    const syms = symbols.map((s) => s.toUpperCase());
    const params = new URLSearchParams({ symbols: syms.join(','), feed: this.config.ALPACA_FEED });
    const url = `${this.config.ALPACA_DATA_URL}/v2/stocks/snapshots?${params.toString()}`;
    const response = await fetch(url, {
      headers: {
        'APCA-API-KEY-ID': this.config.ALPACA_KEY_ID,
        'APCA-API-SECRET-KEY': this.config.ALPACA_SECRET_KEY,
      },
    });
    if (!response.ok) {
      this.logger.warn(`Snapshots failed (${response.status})`);
      return [];
    }
    const body = (await response.json()) as Record<
      string,
      { latestTrade?: { p: number; t: string } }
    >;
    const quotes: Quote[] = [];
    for (const [symbol, snap] of Object.entries(body)) {
      if (snap.latestTrade) {
        quotes.push({
          symbol,
          price: new Prisma.Decimal(String(snap.latestTrade.p)),
          at: new Date(snap.latestTrade.t),
        });
      }
    }
    return quotes;
  }

  async getBars(symbol: string, timeframe: string, start: string, limit: number): Promise<Candle[]> {
    const sym = symbol.toUpperCase();
    const params = new URLSearchParams({
      timeframe,
      start,
      limit: String(limit),
      feed: this.config.ALPACA_FEED,
      adjustment: 'raw',
      sort: 'desc',
    });
    const url = `${this.config.ALPACA_DATA_URL}/v2/stocks/${sym}/bars?${params.toString()}`;
    const response = await fetch(url, {
      headers: {
        'APCA-API-KEY-ID': this.config.ALPACA_KEY_ID,
        'APCA-API-SECRET-KEY': this.config.ALPACA_SECRET_KEY,
      },
    });
    if (!response.ok) {
      this.logger.warn(`Bars ${sym} failed (${response.status})`);
      return [];
    }
    const body = (await response.json()) as {
      bars?: { t: string; o: number; h: number; l: number; c: number; v: number }[];
    };
    return (body.bars ?? [])
      .map((bar) => ({
        t: new Date(bar.t),
        o: new Prisma.Decimal(String(bar.o)),
        h: new Prisma.Decimal(String(bar.h)),
        l: new Prisma.Decimal(String(bar.l)),
        c: new Prisma.Decimal(String(bar.c)),
        v: new Prisma.Decimal(String(bar.v)),
      }))
      .reverse();
  }

  onModuleDestroy(): void {
    this.stopped = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }
    this.ws?.close();
  }

  private ensureConnection(): void {
    if (this.stopped || this.ws) {
      return;
    }
    this.connect();
  }

  private connect(): void {
    this.authenticated = false;
    const ws = new WebSocket(this.config.ALPACA_STREAM_URL);
    this.ws = ws;

    ws.addEventListener('open', () => {
      this.send({ action: 'auth', key: this.config.ALPACA_KEY_ID, secret: this.config.ALPACA_SECRET_KEY });
    });

    ws.addEventListener('message', (event: MessageEvent) => {
      this.handleRaw(event.data);
    });

    ws.addEventListener('close', () => {
      this.authenticated = false;
      this.ws = undefined;
      if (!this.stopped) {
        this.scheduleReconnect();
      }
    });

    ws.addEventListener('error', () => {
      this.logger.warn('Alpaca stream error');
    });
  }

  private scheduleReconnect(): void {
    this.logger.warn(`Reconnecting in ${this.reconnectDelay}ms`);
    this.reconnectTimer = setTimeout(() => this.connect(), this.reconnectDelay);
    this.reconnectDelay = Math.min(this.reconnectDelay * 2, MAX_RECONNECT_DELAY_MS);
  }

  private handleRaw(data: unknown): void {
    const text = typeof data === 'string' ? data : String(data);
    let messages: AlpacaMessage[];
    try {
      const parsed = JSON.parse(text);
      messages = Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      return;
    }
    for (const message of messages) {
      this.handleMessage(message);
    }
  }

  private handleMessage(message: AlpacaMessage): void {
    switch (message.T) {
      case 'success':
        if (message.msg === 'authenticated') {
          this.authenticated = true;
          this.reconnectDelay = INITIAL_RECONNECT_DELAY_MS;
          this.resubscribeAll();
        }
        return;
      case 'subscription':
        return;
      case 'error':
        this.logger.warn(`Alpaca error ${message.code}: ${message.msg}${message.code === SYMBOL_LIMIT_EXCEEDED ? ` (streaming ${this.streaming.size}/${this.config.ALPACA_STREAM_MAX_SYMBOLS})` : ''}`);
        return;
      case 't':
        if (message.S && message.p !== undefined && message.t) {
          this.cache.set({
            symbol: message.S,
            price: new Prisma.Decimal(String(message.p)),
            at: new Date(message.t),
          });
        }
        return;
      default:
        return;
    }
  }

  private resubscribeAll(): void {
    if (this.streaming.size === 0) {
      this.fillStream();
      return;
    }
    this.send({ action: 'subscribe', trades: [...this.streaming] });
    this.fillStream();
  }

  private fillStream(): void {
    const fresh: string[] = [];
    for (const symbol of this.wanted) {
      if (this.streaming.size >= this.config.ALPACA_STREAM_MAX_SYMBOLS) break;
      if (this.streaming.has(symbol)) continue;
      this.streaming.add(symbol);
      fresh.push(symbol);
    }
    if (fresh.length > 0 && this.authenticated) {
      this.send({ action: 'subscribe', trades: fresh });
    }
  }

  private send(payload: Record<string, unknown>): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }
}
