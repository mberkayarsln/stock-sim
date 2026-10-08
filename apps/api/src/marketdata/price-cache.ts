import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Interval } from '@nestjs/schedule';
import { Quote } from './domain/quote';
import { PRICE_TICK } from './events';

export const PRICE_TTL_MS = 30_000;

interface Entry {
  quote: Quote;
  storedAt: number;
}

@Injectable()
export class PriceCache {
  private readonly entries = new Map<string, Entry>();

  constructor(private readonly emitter: EventEmitter2) {}

  get(symbol: string): Quote | undefined {
    const key = symbol.toUpperCase();
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    if (this.expired(entry, Date.now())) {
      this.entries.delete(key);
      return undefined;
    }
    return entry.quote;
  }

  set(quote: Quote): void {
    this.entries.set(quote.symbol.toUpperCase(), { quote, storedAt: Date.now() });
    this.emitter.emit(PRICE_TICK, quote);
  }

  @Interval(60_000)
  sweep(): void {
    const now = Date.now();
    for (const [key, entry] of this.entries) {
      if (this.expired(entry, now)) this.entries.delete(key);
    }
  }

  size(): number {
    return this.entries.size;
  }

  private expired(entry: Entry, now: number): boolean {
    return now - entry.storedAt > PRICE_TTL_MS;
  }
}
