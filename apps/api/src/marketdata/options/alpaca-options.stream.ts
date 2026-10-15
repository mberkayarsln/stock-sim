import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { decode, encode } from '@msgpack/msgpack';
import { AppConfig } from '../../config/app-config';
import { OptionQuoteCache } from './option-quote-cache';
import { OptionQuote, markOf } from './option-types';

export interface OptionStreamMessage {
  T: string;
  msg?: string;
  code?: number;
  S?: string;
  bp?: number;
  ap?: number;
  bs?: number;
  as?: number;
  t?: string | Date;
}

export const MAX_OPTION_STREAM_SYMBOLS = 200;
const MAX_RECONNECT_DELAY_MS = 30000;
const INITIAL_RECONNECT_DELAY_MS = 1000;
const HeaderedWebSocket = WebSocket as unknown as new (url: string, init: { headers: Record<string, string> }) => WebSocket;

export function toLiveQuote(message: OptionStreamMessage): OptionQuote | null {
  if (message.T !== 'q' || !message.S || message.t === undefined) return null;
  const at = message.t instanceof Date ? message.t : new Date(message.t);
  if (Number.isNaN(at.getTime())) return null;
  const bid = new Prisma.Decimal(String(message.bp ?? 0));
  const ask = new Prisma.Decimal(String(message.ap ?? 0));
  return { symbol: message.S.toUpperCase(), bid, ask, mark: markOf(bid, ask), at, bidSize: message.bs, askSize: message.as };
}

@Injectable()
export class AlpacaOptionsStream implements OnModuleDestroy {
  private readonly logger = new Logger(AlpacaOptionsStream.name);
  private ws?: WebSocket;
  private authenticated = false;
  private stopped = false;
  private reconnectDelay = INITIAL_RECONNECT_DELAY_MS;
  private reconnectTimer?: NodeJS.Timeout;
  private readonly subscribed = new Set<string>();

  constructor(
    private readonly config: AppConfig,
    private readonly cache: OptionQuoteCache,
  ) {}

  subscribe(symbols: string[]): string[] {
    if (!this.config.OPTIONS_STREAM_ENABLED) return [];
    const accepted: string[] = [];
    const fresh: string[] = [];
    for (const symbol of symbols.map((s) => s.toUpperCase())) {
      if (this.subscribed.has(symbol)) {
        accepted.push(symbol);
        continue;
      }
      if (this.subscribed.size >= MAX_OPTION_STREAM_SYMBOLS) continue;
      this.subscribed.add(symbol);
      fresh.push(symbol);
      accepted.push(symbol);
    }
    if (fresh.length > 0) {
      this.ensureConnection();
      if (this.authenticated) this.send({ action: 'subscribe', quotes: fresh });
    }
    return accepted;
  }

  unsubscribe(symbols: string[]): void {
    const drop = symbols.map((s) => s.toUpperCase()).filter((s) => this.subscribed.has(s));
    for (const symbol of drop) {
      this.subscribed.delete(symbol);
      this.cache.delete(symbol);
    }
    if (drop.length > 0 && this.authenticated) this.send({ action: 'unsubscribe', quotes: drop });
  }

  size(): number {
    return this.subscribed.size;
  }

  receive(messages: OptionStreamMessage[]): void {
    for (const message of messages) {
      switch (message.T) {
        case 'success':
          if (message.msg === 'authenticated') {
            this.authenticated = true;
            this.reconnectDelay = INITIAL_RECONNECT_DELAY_MS;
            if (this.subscribed.size > 0) this.send({ action: 'subscribe', quotes: [...this.subscribed] });
          }
          break;
        case 'error':
          this.logger.warn(`Alpaca option stream error ${message.code}: ${message.msg}`);
          break;
        case 'q': {
          const quote = toLiveQuote(message);
          if (quote && this.subscribed.has(quote.symbol)) this.cache.set(quote);
          break;
        }
        default:
          break;
      }
    }
  }

  onModuleDestroy(): void {
    this.stopped = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.ws?.close();
  }

  private ensureConnection(): void {
    if (this.stopped || this.ws || this.reconnectTimer) return;
    this.connect();
  }

  private connect(): void {
    this.reconnectTimer = undefined;
    this.authenticated = false;
    const ws = new HeaderedWebSocket(`${this.config.ALPACA_OPTIONS_STREAM_URL}/${this.config.ALPACA_OPTIONS_FEED}`, {
      headers: { 'Content-Type': 'application/msgpack' },
    });
    ws.binaryType = 'arraybuffer';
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
      this.cache.clear();
      if (!this.stopped && this.subscribed.size > 0) this.scheduleReconnect();
    });

    ws.addEventListener('error', () => {
      this.logger.warn('Alpaca option stream error');
    });
  }

  private scheduleReconnect(): void {
    this.logger.warn(`Option stream reconnecting in ${this.reconnectDelay}ms`);
    this.reconnectTimer = setTimeout(() => this.connect(), this.reconnectDelay);
    this.reconnectDelay = Math.min(this.reconnectDelay * 2, MAX_RECONNECT_DELAY_MS);
  }

  private handleRaw(data: unknown): void {
    let parsed: unknown;
    try {
      parsed = typeof data === 'string' ? JSON.parse(data) : decode(data instanceof ArrayBuffer ? new Uint8Array(data) : (data as Uint8Array));
    } catch {
      return;
    }
    this.receive((Array.isArray(parsed) ? parsed : [parsed]) as OptionStreamMessage[]);
  }

  private send(payload: Record<string, unknown>): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) this.ws.send(encode(payload));
  }
}
