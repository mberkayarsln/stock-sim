import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotificationKind } from '@prisma/client';
import { ORDER_EXPIRED, ORDER_FILLED, ORDER_REJECTED, OrderEvent } from '../matching/events';
import { NotificationsService } from './notifications.service';
import { PRICE_ALERT_TRIGGERED, PriceAlertTriggeredEvent } from '../alerts/events';

@Injectable()
export class NotificationsListener {
  constructor(private readonly notifications: NotificationsService) {}

  @OnEvent(ORDER_FILLED)
  onFilled(event: OrderEvent): Promise<void> {
    return this.notifications.createForOrder(event.orderId, NotificationKind.ORDER_FILLED);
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
