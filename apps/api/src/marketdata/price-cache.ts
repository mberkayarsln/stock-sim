import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Quote } from './domain/quote';
import { PRICE_TICK } from './events';

@Injectable()
export class PriceCache {
  private readonly quotes = new Map<string, Quote>();

  constructor(private readonly emitter: EventEmitter2) {}

  get(symbol: string): Quote | undefined {
    return this.quotes.get(symbol.toUpperCase());
  }

  set(quote: Quote): void {
    this.quotes.set(quote.symbol.toUpperCase(), quote);
    this.emitter.emit(PRICE_TICK, quote);
  }

  snapshot(): Quote[] {
    return [...this.quotes.values()];
  }
}
