export type Timeframe = '1G' | '1H' | '1A' | '3A' | '1Y' | '5Y';

export const TIMEFRAMES: Timeframe[] = ['1G', '1H', '1A', '3A', '1Y', '5Y'];

const DAY = 24 * 60 * 60 * 1000;

interface TimeframeConfig {
  alpaca: string;
  spanMs: number;
  limit: number;
}

const CONFIG: Record<Timeframe, TimeframeConfig> = {
  '1G': { alpaca: '5Min', spanMs: DAY, limit: 200 },
  '1H': { alpaca: '1Hour', spanMs: 7 * DAY, limit: 200 },
  '1A': { alpaca: '1Day', spanMs: 30 * DAY, limit: 60 },
  '3A': { alpaca: '1Day', spanMs: 90 * DAY, limit: 120 },
  '1Y': { alpaca: '1Day', spanMs: 365 * DAY, limit: 400 },
  '5Y': { alpaca: '1Week', spanMs: 5 * 365 * DAY, limit: 300 },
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
