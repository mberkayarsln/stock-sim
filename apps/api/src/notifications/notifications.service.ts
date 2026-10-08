import { Injectable } from '@nestjs/common';
import { Currency, Instrument, NotificationKind, Order, PriceAlert } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { Language } from '../common/i18n/language';
import { NotificationView, toNotificationView } from './notification.view';
import { PushService } from './push.service';
import { UserEventsGateway } from './user-events.gateway';
import { formatPrice } from './format-price';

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
    alertAbove: (symbol: string, target: string) => `${symbol} ${target} üzerine çıktı`,
    alertBelow: (symbol: string, target: string) => `${symbol} ${target} altına indi`,
    alertBody: (price: string) => `Son fiyat ${price}`,
  },
  en: {
    filled: (symbol: string, buy: boolean) => `${symbol} ${buy ? 'buy' : 'sell'} order filled`,
    rejected: (symbol: string) => `${symbol} order rejected`,
    rejectedBody: 'The order was not accepted',
    expired: (symbol: string) => `${symbol} limit order expired`,
    quantity: (qty: string) => `${qty} ${qty === '1' ? 'share' : 'shares'}`,
    alertAbove: (symbol: string, target: string) => `${symbol} rose above ${target}`,
    alertBelow: (symbol: string, target: string) => `${symbol} fell below ${target}`,
    alertBody: (price: string) => `Last price ${price}`,
  },
};

type OrderWithInstrument = Order & { instrument: Instrument };
type AlertWithInstrument = PriceAlert & { instrument: Instrument };

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly push: PushService,
    private readonly events: UserEventsGateway,
  ) {}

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
    this.events.notificationCreated(order.userId);
    const user = await this.prisma.user.findUnique({ where: { id: order.userId }, select: { notifyOrders: true } });
    if (user?.notifyOrders) {
      await this.push.sendToUser(order.userId, (lang) => this.build(order, kind, lang), { type: 'order', orderId });
    }
  }

  async createForPriceAlert(alertId: string): Promise<void> {
    const alert = await this.prisma.priceAlert.findUnique({ where: { id: alertId }, include: { instrument: true } });
    if (!alert || !alert.triggeredAt) {
      return;
    }
    const { title, body } = this.buildAlert(alert, 'tr');
    await this.prisma.notification.create({
      data: { userId: alert.userId, kind: NotificationKind.PRICE_ALERT, title, body, priceAlertId: alert.id },
    });
    this.events.notificationCreated(alert.userId);
    const user = await this.prisma.user.findUnique({ where: { id: alert.userId }, select: { notifyPriceAlerts: true } });
    if (user?.notifyPriceAlerts) {
      await this.push.sendToUser(alert.userId, (lang) => this.buildAlert(alert, lang), {
        type: 'priceAlert',
        instrumentId: alert.instrumentId,
        symbol: alert.instrument.symbol,
      });
    }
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
    const alertIds = rows.map((r) => r.priceAlertId).filter((id): id is string => id !== null);
    const alerts = await this.prisma.priceAlert.findMany({
      where: { id: { in: alertIds }, userId },
      include: { instrument: true },
    });
    const alertById = new Map(alerts.map((a) => [a.id, a]));
    return rows.map((row) => {
      const order = row.orderId ? byId.get(row.orderId) : undefined;
      if (order) return toNotificationView({ ...row, ...this.build(order, row.kind, lang) });
      const alert = row.priceAlertId ? alertById.get(row.priceAlertId) : undefined;
      if (alert) return toNotificationView({ ...row, ...this.buildAlert(alert, lang) });
      return toNotificationView(row);
    });
  }

  async markRead(userId: string, id: string): Promise<void> {
    await this.prisma.notification.updateMany({ where: { id, userId }, data: { read: true } });
  }

  async markAllRead(userId: string): Promise<void> {
    await this.prisma.notification.updateMany({ where: { userId, read: false }, data: { read: true } });
  }

  private buildAlert(alert: AlertWithInstrument, lang: Language): { title: string; body: string } {
    const text = TEXT[lang];
    const sym = SYMBOLS[alert.instrument.currency];
    const target = `${sym}${formatPrice(alert.targetPrice, lang)}`;
    const symbol = alert.instrument.symbol;
    return {
      title: alert.direction === 'ABOVE' ? text.alertAbove(symbol, target) : text.alertBelow(symbol, target),
      body: text.alertBody(`${sym}${formatPrice(alert.triggeredPrice ?? alert.targetPrice, lang)}`),
    };
  }

  private build(order: OrderWithInstrument, kind: NotificationKind, lang: Language): { title: string; body: string } {
    const text = TEXT[lang];
    const sym = SYMBOLS[order.instrument.currency];
    const symbol = order.instrument.symbol;
    const qty = text.quantity(order.quantity.toString());

    if (kind === NotificationKind.ORDER_FILLED) {
      const price = order.filledPrice ? `${sym}${formatPrice(order.filledPrice, lang)}` : '';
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
    const limit = order.limitPrice ? ` · limit ${sym}${formatPrice(order.limitPrice, lang)}` : '';
    return {
      title: text.expired(symbol),
      body: `${qty}${limit}`,
    };
  }
}
