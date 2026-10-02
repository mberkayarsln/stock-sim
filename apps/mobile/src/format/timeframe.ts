import { i18n } from '@/i18n';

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

export function periodLabel(tf: Timeframe): string {
  return i18n.t(`timeframe.period${tf}`);
}

export function timeframeLabel(tf: Timeframe): string {
  return i18n.t(`timeframe.tab${tf}`);
}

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
