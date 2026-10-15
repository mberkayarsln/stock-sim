import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Cron } from '@nestjs/schedule';
import { OrderType } from '@prisma/client';
import { OPTION_QUOTE } from '../marketdata/events';
import { OptionQuote } from '../marketdata/options/option-types';
import { MarketCalendar } from './calendar/market-calendar';
import { limitFillPrice } from './limit-condition';
import { MatchingOrchestrator } from './matching.orchestrator';
import { OptionPricer } from './option-pricer';
import { PendingEntry, PendingOrderBook } from './pending-order-book';

@Injectable()
export class OptionOrderPoller {
  private readonly logger = new Logger(OptionOrderPoller.name);
  private running = false;

  constructor(
    private readonly calendar: MarketCalendar,
    private readonly book: PendingOrderBook,
    private readonly pricer: OptionPricer,
    private readonly orchestrator: MatchingOrchestrator,
  ) {}

  @Cron('* 9-16 * * 1-5', { timeZone: 'America/New_York' })
  async scheduled(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      await this.poll(new Date());
    } catch (error) {
      this.logger.warn(`Option order poll failed: ${String(error)}`);
    } finally {
      this.running = false;
    }
  }

  async poll(now: Date): Promise<void> {
    if (!this.calendar.isOpen(now)) return;
    const entries = this.book.options();
    if (entries.length === 0) return;
    const quotes = await this.pricer.quotes(entries.map((e) => e.symbol));
    await this.evaluate(entries, quotes, now);
  }

  @OnEvent(OPTION_QUOTE)
  async onQuote(quote: OptionQuote, now = new Date()): Promise<void> {
    if (!this.calendar.isOpen(now)) return;
    const entries = this.book.forSymbol(quote.symbol).filter((entry) => entry.contract.type === 'OPTION');
    if (entries.length === 0) return;
    try {
      await this.evaluate(entries, new Map([[quote.symbol.toUpperCase(), quote]]), now);
    } catch (error) {
      this.logger.warn(`Option quote fill failed: ${String(error)}`);
    }
  }

  private async evaluate(entries: PendingEntry[], quotes: Map<string, OptionQuote>, now: Date): Promise<void> {
    for (const { order, contract, symbol } of entries) {
      const quote = quotes.get(symbol);
      if (!quote || quote.at.getTime() <= order.createdAt.getTime()) continue;
      const price = this.pricer.priceFor(order.side, quote, now);
      if (!price) continue;
      if (order.type === OrderType.LIMIT && !limitFillPrice(order.side, price, order.limitPrice!)) continue;
      await this.orchestrator.tryFill(order, contract, price);
    }
  }
}
