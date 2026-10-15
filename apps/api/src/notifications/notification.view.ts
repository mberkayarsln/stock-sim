import { Notification, NotificationKind } from '@prisma/client';

export type NotificationClientKind = 'order' | 'alert' | 'expired' | 'info' | 'leaderboard';

export interface NotificationView {
  id: string;
  kind: NotificationClientKind;
  title: string;
  body: string;
  read: boolean;
  orderId: string | null;
  leaderboard: { key: string; rank: number; returnPct: string } | null;
  priceDirection: 'up' | 'down' | null;
  createdAt: string;
}

const KIND_MAP: Record<NotificationKind, NotificationClientKind> = {
  ORDER_FILLED: 'order',
  ORDER_REJECTED: 'alert',
  ORDER_EXPIRED: 'expired',
  PRICE_ALERT: 'info',
  LEADERBOARD_RESULT: 'leaderboard',
  OPTION_EXPIRED: 'expired',
};

export function toNotificationView(row: Notification, priceDirection: 'up' | 'down' | null = null): NotificationView {
  return {
    id: row.id,
    kind: KIND_MAP[row.kind],
    title: row.title,
    body: row.body,
    read: row.read,
    orderId: row.orderId,
    leaderboard:
      row.leaderboardKey && row.leaderboardRank !== null && row.leaderboardReturn !== null
        ? { key: row.leaderboardKey, rank: row.leaderboardRank, returnPct: row.leaderboardReturn.toString() }
        : null,
    priceDirection,
    createdAt: row.createdAt.toISOString(),
  };
}
