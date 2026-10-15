import { Injectable } from '@nestjs/common';
import { OrderSide, Prisma } from '@prisma/client';
import { AppConfig } from '../config/app-config';
import { OptionMarketService } from '../marketdata/options/option-market.service';
import { OptionQuote } from '../marketdata/options/option-types';

export function optionFillPrice(side: OrderSide, quote: OptionQuote, now: Date, maxAgeMs: number): Prisma.Decimal | null {
  if (now.getTime() - quote.at.getTime() > maxAgeMs) return null;
  if (side === OrderSide.BUY) return quote.ask.greaterThan(0) ? quote.ask : null;
  return quote.bid.greaterThanOrEqualTo(0) ? quote.bid : null;
}

@Injectable()
export class OptionPricer {
  constructor(
    private readonly market: OptionMarketService,
    private readonly config: AppConfig,
  ) {}

  async quotes(symbols: string[]): Promise<Map<string, OptionQuote>> {
    const quotes = await this.market.quotes(symbols);
    return new Map(quotes.map((q) => [q.symbol.toUpperCase(), q]));
  }

  priceFor(side: OrderSide, quote: OptionQuote | undefined, now = new Date()): Prisma.Decimal | null {
    return quote ? optionFillPrice(side, quote, now, this.config.OPTION_QUOTE_MAX_AGE_MS) : null;
  }

  async marketPrice(symbol: string, side: OrderSide, now = new Date()): Promise<Prisma.Decimal | null> {
    const quotes = await this.quotes([symbol]);
    return this.priceFor(side, quotes.get(symbol.toUpperCase()), now);
  }
}
