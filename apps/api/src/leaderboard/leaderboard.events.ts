import { LeaderboardPeriod } from '@prisma/client';

export const LEADERBOARD_PERIOD_CLOSED = 'leaderboard.period-closed';
export const LEADERBOARD_UPDATED = 'leaderboard.updated';

export interface LeaderboardPeriodClosedEvent {
  period: LeaderboardPeriod;
  key: string;
  results: { userId: string; rank: number; returnPct: string }[];
}
