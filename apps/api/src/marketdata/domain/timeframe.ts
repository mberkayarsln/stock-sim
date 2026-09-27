export type Timeframe = '1G' | '1H' | '1A' | '3A' | '1Y' | '5Y';

export const TIMEFRAMES: Timeframe[] = ['1G', '1H', '1A', '3A', '1Y', '5Y'];

const DAY = 24 * 60 * 60 * 1000;

interface TimeframeConfig {
  alpaca: string;
  spanMs: number;
  limit: number;
}

const CONFIG: Record<Timeframe, TimeframeConfig> = {
  '1G': { alpaca: '5Min', spanMs: 5 * DAY, limit: 78 },
  '1H': { alpaca: '1Hour', spanMs: 14 * DAY, limit: 42 },
  '1A': { alpaca: '1Day', spanMs: 45 * DAY, limit: 22 },
  '3A': { alpaca: '1Day', spanMs: 130 * DAY, limit: 66 },
  '1Y': { alpaca: '1Day', spanMs: 400 * DAY, limit: 252 },
  '5Y': { alpaca: '1Week', spanMs: 6 * 365 * DAY, limit: 260 },
};

export interface ResolvedTimeframe {
  alpaca: string;
  start: string;
  limit: number;
}

export function resolveTimeframe(timeframe: Timeframe): ResolvedTimeframe {
  const config = CONFIG[timeframe];
  const start = new Date(Date.now() - config.spanMs).toISOString();
  return { alpaca: config.alpaca, start, limit: config.limit };
}
