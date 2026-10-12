import { Notification, NotificationKind } from '@prisma/client';

export type NotificationClientKind = 'order' | 'alert' | 'expired' | 'info' | 'leaderboard';

export interface NotificationView {
  id: string;
  kind: NotificationClientKind;
  title: string;
  body: string;
  read: boolean;
  orderId: string | null;
  createdAt: string;
}

const KIND_MAP: Record<NotificationKind, NotificationClientKind> = {
  ORDER_FILLED: 'order',
  ORDER_REJECTED: 'alert',
  ORDER_EXPIRED: 'expired',
  PRICE_ALERT: 'info',
  LEADERBOARD_RESULT: 'leaderboard',
};

export function toNotificationView(row: Notification): NotificationView {
  return {
    id: row.id,
    kind: KIND_MAP[row.kind],
    title: row.title,
    body: row.body,
    read: row.read,
    orderId: row.orderId,
    createdAt: row.createdAt.toISOString(),
  };
}
