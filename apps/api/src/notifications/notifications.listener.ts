import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotificationKind } from '@prisma/client';
import { OPTION_EXPIRED, ORDER_EXPIRED, ORDER_FILLED, ORDER_REJECTED, OrderEvent, OrderFilledEvent } from '../matching/events';
import { NotificationsService } from './notifications.service';
import { PRICE_ALERT_TRIGGERED, PriceAlertTriggeredEvent } from '../alerts/events';

@Injectable()
export class NotificationsListener {
  constructor(private readonly notifications: NotificationsService) {}

  @OnEvent(ORDER_FILLED)
  async onFilled(event: OrderFilledEvent): Promise<void> {
    if (event.settlement) return;
    await this.notifications.createForOrder(event.orderId, NotificationKind.ORDER_FILLED);
  }

  @OnEvent(OPTION_EXPIRED)
  onOptionExpired(event: OrderEvent): Promise<void> {
    return this.notifications.createForOrder(event.orderId, NotificationKind.OPTION_EXPIRED);
  }

  @OnEvent(ORDER_REJECTED)
  onRejected(event: OrderEvent): Promise<void> {
    return this.notifications.createForOrder(event.orderId, NotificationKind.ORDER_REJECTED);
  }

  @OnEvent(PRICE_ALERT_TRIGGERED)
  onPriceAlert(event: PriceAlertTriggeredEvent): Promise<void> {
    return this.notifications.createForPriceAlert(event.alertId);
  }

  @OnEvent(ORDER_EXPIRED)
  onExpired(event: OrderEvent): Promise<void> {
    return this.notifications.createForOrder(event.orderId, NotificationKind.ORDER_EXPIRED);
  }
}
