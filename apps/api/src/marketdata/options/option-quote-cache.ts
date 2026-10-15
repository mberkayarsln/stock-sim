import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { OPTION_QUOTE } from '../events';
import { OptionQuote } from './option-types';

@Injectable()
export class OptionQuoteCache {
  private readonly quotes = new Map<string, OptionQuote>();

  constructor(private readonly emitter: EventEmitter2) {}

  get(symbol: string): OptionQuote | undefined {
    return this.quotes.get(symbol.toUpperCase());
  }

  set(quote: OptionQuote): void {
    const key = quote.symbol.toUpperCase();
    const previous = this.quotes.get(key);
    if (previous && previous.at.getTime() > quote.at.getTime()) return;
    this.quotes.set(key, quote);
    this.emitter.emit(OPTION_QUOTE, quote);
  }

  delete(symbol: string): void {
    this.quotes.delete(symbol.toUpperCase());
  }

  clear(): void {
    this.quotes.clear();
  }
}
