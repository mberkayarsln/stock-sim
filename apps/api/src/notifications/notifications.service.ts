import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Currency, Instrument, NotificationKind, Order, Prisma, PriceAlert } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { Language } from '../common/i18n/language';
import { NotificationView, toNotificationView } from './notification.view';
import { PushService } from './push.service';
import { UserEventsGateway } from './user-events.gateway';
import { formatPrice } from './format-price';
import { formatReturn } from './format-return';
import { LEADERBOARD_PERIOD_CLOSED, LeaderboardPeriodClosedEvent } from '../leaderboard/leaderboard.events';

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
    weeklyTitle: 'Haftalık sıralama',
    weeklyBody: (rank: number, ret: string) => `${rank <= 3 ? 'Tebrikler! ' : ''}Haftayı ${rank}. sırada bitirdiniz · ${ret}`,
    contracts: (qty: string) => `${qty} kontrat`,
    optionExpired: (label: string) => `${label} vadesi doldu`,
    optionPaid: (qty: string, amount: string) => `${qty} · ${amount} hesabınıza eklendi`,
    optionWorthless: (qty: string) => `${qty} değersiz sona erdi`,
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
    weeklyTitle: 'Weekly leaderboard',
    weeklyBody: (rank: number, ret: string) => `${rank <= 3 ? 'Congratulations! ' : ''}You finished the week at #${rank} · ${ret}`,
    contracts: (qty: string) => `${qty} ${qty === '1' ? 'contract' : 'contracts'}`,
    optionExpired: (label: string) => `${label} expired`,
    optionPaid: (qty: string, amount: string) => `${qty} · ${amount} added to your cash`,
    optionWorthless: (qty: string) => `${qty} expired worthless`,
  },
};

type OrderWithInstrument = Order & { instrument: Instrument };

const MONTH = { tr: new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', timeZone: 'UTC' }), en: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) };

export function optionLabel(instrument: Pick<Instrument, 'symbol' | 'underlyingSymbol' | 'expiration' | 'strike' | 'optionType'>, lang: Language): string {
  if (!instrument.underlyingSymbol || !instrument.expiration || !instrument.strike || !instrument.optionType) return instrument.symbol;
  const side = instrument.optionType === 'CALL' ? 'Call' : 'Put';
  return `${instrument.underlyingSymbol} ${MONTH[lang].format(instrument.expiration)} ${instrument.strike.toString()} ${side}`;
}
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
    const { title, body } = this.build(order, kind, 'en');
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
    const { title, body } = this.buildAlert(alert, 'en');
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

  @OnEvent(LEADERBOARD_PERIOD_CLOSED)
  async onLeaderboardClosed(event: LeaderboardPeriodClosedEvent): Promise<void> {
    if (event.period !== 'WEEK' || event.results.length === 0) return;
    const existing = await this.prisma.notification.findMany({
      where: { leaderboardKey: event.key, userId: { in: event.results.map((r) => r.userId) } },
      select: { userId: true },
    });
    const notified = new Set(existing.map((n) => n.userId));
    const fresh = event.results.filter((r) => !notified.has(r.userId));
    if (fresh.length === 0) return;
    await this.prisma.notification.createMany({
      data: fresh.map((r) => ({
        userId: r.userId,
        kind: NotificationKind.LEADERBOARD_RESULT,
        ...this.buildLeaderboard(r.rank, new Prisma.Decimal(r.returnPct), 'en'),
        leaderboardKey: event.key,
        leaderboardRank: r.rank,
        leaderboardReturn: new Prisma.Decimal(r.returnPct),
      })),
      skipDuplicates: true,
    });
    for (const r of fresh) {
      this.events.notificationCreated(r.userId);
      await this.push.sendToUser(r.userId, (lang) => this.buildLeaderboard(r.rank, new Prisma.Decimal(r.returnPct), lang), { type: 'leaderboard' });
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
      if (alert) return toNotificationView({ ...row, ...this.buildAlert(alert, lang) }, alert.direction === 'ABOVE' ? 'up' : 'down');
      if (row.leaderboardRank !== null && row.leaderboardReturn !== null) {
        return toNotificationView({ ...row, ...this.buildLeaderboard(row.leaderboardRank, row.leaderboardReturn, lang) });
      }
      return toNotificationView(row);
    });
  }

  async markRead(userId: string, id: string): Promise<void> {
    await this.prisma.notification.updateMany({ where: { id, userId }, data: { read: true } });
  }

  async markAllRead(userId: string): Promise<void> {
    await this.prisma.notification.updateMany({ where: { userId, read: false }, data: { read: true } });
  }

  private buildLeaderboard(rank: number, returnPct: Prisma.Decimal, lang: Language): { title: string; body: string } {
    const text = TEXT[lang];
    return { title: text.weeklyTitle, body: text.weeklyBody(rank, formatReturn(returnPct, lang)) };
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
    const option = order.instrument.type === 'OPTION';
    const symbol = option ? optionLabel(order.instrument, lang) : order.instrument.symbol;
    const qty = option ? text.contracts(order.quantity.toString()) : text.quantity(order.quantity.toString());

    if (kind === NotificationKind.OPTION_EXPIRED) {
      const payout = (order.filledPrice ?? new Prisma.Decimal(0)).times(order.quantity).times(order.instrument.multiplier);
      return {
        title: text.optionExpired(symbol),
        body: payout.greaterThan(0) ? text.optionPaid(qty, `+${sym}${formatPrice(payout, lang)}`) : text.optionWorthless(qty),
      };
    }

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
