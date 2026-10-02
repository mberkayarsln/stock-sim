import { Injectable } from '@nestjs/common';
import { Currency, Instrument, NotificationKind, Order } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { Language } from '../common/i18n/language';
import { NotificationView, toNotificationView } from './notification.view';

const SYMBOLS: Record<Currency, string> = { USD: '$', TRY: '₺', EUR: '€' };

const REJECT_REASONS: Record<string, Record<Language, string>> = {
  'Insufficient funds': { tr: 'Yetersiz bakiye', en: 'Insufficient funds' },
  'Insufficient position': { tr: 'Yetersiz pozisyon', en: 'Insufficient position' },
  'No market price available': { tr: 'Piyasa fiyatı bulunamadı', en: 'No market price available' },
};

const TEXT = {
  tr: {
    filled: (symbol: string, buy: boolean) => `${symbol} ${buy ? 'alışı' : 'satışı'} gerçekleşti`,
    rejected: (symbol: string) => `${symbol} emri reddedildi`,
    rejectedBody: 'Emir kabul edilmedi',
    expired: (symbol: string) => `${symbol} limit emri süresi doldu`,
    quantity: (qty: string) => `${qty} adet`,
  },
  en: {
    filled: (symbol: string, buy: boolean) => `${symbol} ${buy ? 'buy' : 'sell'} order filled`,
    rejected: (symbol: string) => `${symbol} order rejected`,
    rejectedBody: 'The order was not accepted',
    expired: (symbol: string) => `${symbol} limit order expired`,
    quantity: (qty: string) => `${qty} ${qty === '1' ? 'share' : 'shares'}`,
  },
};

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
    const { title, body } = this.build(order, kind, 'tr');
    await this.prisma.notification.create({
      data: { userId: order.userId, kind, title, body, orderId },
    });
  }

  async list(userId: string, lang: Language): Promise<NotificationView[]> {
    const rows = await this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const orderIds = rows.map((r) => r.orderId).filter((id): id is string => id !== null);
    const orders = await this.prisma.order.findMany({
      where: { id: { in: orderIds }, userId },
      include: { instrument: true },
    });
    const byId = new Map(orders.map((o) => [o.id, o]));
    return rows.map((row) => {
      const order = row.orderId ? byId.get(row.orderId) : undefined;
      return toNotificationView(order ? { ...row, ...this.build(order, row.kind, lang) } : row);
    });
  }

  async markRead(userId: string, id: string): Promise<void> {
    await this.prisma.notification.updateMany({ where: { id, userId }, data: { read: true } });
  }

  async markAllRead(userId: string): Promise<void> {
    await this.prisma.notification.updateMany({ where: { userId, read: false }, data: { read: true } });
  }

  private build(order: OrderWithInstrument, kind: NotificationKind, lang: Language): { title: string; body: string } {
    const text = TEXT[lang];
    const sym = SYMBOLS[order.instrument.currency];
    const symbol = order.instrument.symbol;
    const qty = text.quantity(order.quantity.toString());

    if (kind === NotificationKind.ORDER_FILLED) {
      const price = order.filledPrice ? `${sym}${order.filledPrice.toString()}` : '';
      return {
        title: text.filled(symbol, order.side === 'BUY'),
        body: `${qty}${price ? ` @ ${price}` : ''}`,
      };
    }
    if (kind === NotificationKind.ORDER_REJECTED) {
      const reason = order.rejectReason ? REJECT_REASONS[order.rejectReason]?.[lang] ?? order.rejectReason : null;
      return {
        title: text.rejected(symbol),
        body: reason ?? text.rejectedBody,
      };
    }
    const limit = order.limitPrice ? ` · limit ${sym}${order.limitPrice.toString()}` : '';
    return {
      title: text.expired(symbol),
      body: `${qty}${limit}`,
    };
  }
}
