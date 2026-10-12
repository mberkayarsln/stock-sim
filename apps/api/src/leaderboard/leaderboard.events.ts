import { LeaderboardPeriod } from '@prisma/client';

export const LEADERBOARD_PERIOD_CLOSED = 'leaderboard.period-closed';

export interface LeaderboardPeriodClosedEvent {
  period: LeaderboardPeriod;
  key: string;
  results: { userId: string; rank: number; returnPct: string }[];
}
