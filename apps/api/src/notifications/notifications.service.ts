import { Injectable } from '@nestjs/common';
import { Currency, Instrument, NotificationKind, Order } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationView, toNotificationView } from './notification.view';

const SYMBOLS: Record<Currency, string> = { USD: '$', TRY: '₺', EUR: '€' };

type OrderWithInstrument = Order & { instrument: Instrument };

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async createForOrder(orderId: string, kind: NotificationKind): Promise<void> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { instrument: true },
    });
    if (!order) {
      return;
    }
    const { title, body } = this.build(order, kind);
    await this.prisma.notification.create({
      data: { userId: order.userId, kind, title, body, orderId },
    });
  }

  async list(userId: string): Promise<NotificationView[]> {
    const rows = await this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return rows.map(toNotificationView);
  }

  async markRead(userId: string, id: string): Promise<void> {
    await this.prisma.notification.updateMany({ where: { id, userId }, data: { read: true } });
  }

  async markAllRead(userId: string): Promise<void> {
    await this.prisma.notification.updateMany({ where: { userId, read: false }, data: { read: true } });
  }

  private build(order: OrderWithInstrument, kind: NotificationKind): { title: string; body: string } {
    const sym = SYMBOLS[order.instrument.currency];
    const symbol = order.instrument.symbol;
    const qty = order.quantity.toString();
    const side = order.side === 'BUY' ? 'alışı' : 'satışı';

    if (kind === NotificationKind.ORDER_FILLED) {
      const price = order.filledPrice ? `${sym}${order.filledPrice.toString()}` : '';
      return {
        title: `${symbol} ${side} gerçekleşti`,
        body: `${qty} adet${price ? ` @ ${price}` : ''}`,
      };
    }
    if (kind === NotificationKind.ORDER_REJECTED) {
      return {
        title: `${symbol} emri reddedildi`,
        body: order.rejectReason ?? 'Emir kabul edilmedi',
      };
    }
    const limit = order.limitPrice ? ` · limit ${sym}${order.limitPrice.toString()}` : '';
    return {
      title: `${symbol} limit emri süresi doldu`,
      body: `${qty} adet${limit}`,
    };
  }
}
