import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotificationKind } from '@prisma/client';
import { ORDER_EXPIRED, ORDER_FILLED, ORDER_REJECTED, OrderEvent } from '../matching/events';
import { NotificationsService } from './notifications.service';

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

  @OnEvent(ORDER_EXPIRED)
  onExpired(event: OrderEvent): Promise<void> {
    return this.notifications.createForOrder(event.orderId, NotificationKind.ORDER_EXPIRED);
  }
}
