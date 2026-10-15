import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { OrderType } from '@prisma/client';
import { MarketCalendar } from './calendar/market-calendar';
import { limitFillPrice } from './limit-condition';
import { MatchingOrchestrator } from './matching.orchestrator';
import { OptionPricer } from './option-pricer';
import { PendingOrderBook } from './pending-order-book';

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
