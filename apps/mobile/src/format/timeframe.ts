export type Timeframe = '1G' | '1H' | '1A' | '3A' | '1Y' | '5Y';

export const TIMEFRAMES: Timeframe[] = ['1G', '1H', '1A', '3A', '1Y', '5Y'];

const DAY = 24 * 60 * 60 * 1000;

const CONFIG: Record<Timeframe, { alpaca: string; spanMs: number }> = {
  '1G': { alpaca: '5Min', spanMs: DAY },
  '1H': { alpaca: '1Hour', spanMs: 7 * DAY },
  '1A': { alpaca: '1Day', spanMs: 30 * DAY },
  '3A': { alpaca: '1Day', spanMs: 90 * DAY },
  '1Y': { alpaca: '1Day', spanMs: 365 * DAY },
  '5Y': { alpaca: '1Week', spanMs: 5 * 365 * DAY },
};

export const PERIOD_LABEL: Record<Timeframe, string> = {
  '1G': 'bugün',
  '1H': 'son 1 hafta',
  '1A': 'son 1 ay',
  '3A': 'son 3 ay',
  '1Y': 'son 1 yıl',
  '5Y': 'son 5 yıl',
};

export function resolveTimeframe(tf: Timeframe): {
  alpaca: string;
  from: string;
  to: string;
} {
  const { alpaca, spanMs } = CONFIG[tf];
  const to = new Date();
  const from = new Date(to.getTime() - spanMs);
  return { alpaca, from: from.toISOString(), to: to.toISOString() };
}
