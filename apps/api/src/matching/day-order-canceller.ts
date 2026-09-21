import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { OrderService } from './order.service';

@Injectable()
export class DayOrderCanceller {
  private readonly logger = new Logger(DayOrderCanceller.name);

  constructor(private readonly orders: OrderService) {}

  @Cron('0 16 * * 1-5', { timeZone: 'America/New_York' })
  async handleSessionClose(): Promise<void> {
    const cancelled = await this.orders.expireDayOrders();
    if (cancelled > 0) {
      this.logger.log(`Session close: cancelled ${cancelled} DAY orders`);
    }
  }
}
