import { currentLanguage } from '@/i18n';
import { formatNumber, pct } from './money';

const MINUS = '−';

export function returnDecimals(abs: number): number {
  if (abs === 0) return 2;
  if (abs >= 1) return 1;
  return Math.min(6, Math.max(2, -Math.floor(Math.log10(abs)) + 1));
}

export function formatReturn(value: string): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  const sign = n > 0 ? '+' : n < 0 ? MINUS : '';
  return `${sign}${pct(formatNumber(Math.abs(n), returnDecimals(Math.abs(n))))}`;
}

export function formatProfit(value: string): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  const sign = n > 0 ? '+' : n < 0 ? MINUS : '';
  return `${sign}$${formatNumber(Math.abs(n), 0)}`;
}

export function formatCount(n: number): string {
  return formatNumber(n, 0);
}

type Translate = (key: string, opts?: Record<string, unknown>) => string;

export function formatDuration(ms: number, t: Translate): string {
  const totalMin = Math.max(Math.ceil(ms / 60_000), 0);
  const d = Math.floor(totalMin / 1440);
  const h = Math.floor((totalMin % 1440) / 60);
  const m = totalMin % 60;
  if (d > 0) return t('leaderboard.days', { d, h });
  if (h > 0) return t('leaderboard.hours', { h, m });
  return t('leaderboard.minutes', { m });
}

function locale(): string {
  return currentLanguage() === 'tr' ? 'tr-TR' : 'en-US';
}

export function formatClock(iso: string): string {
  return new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));
}

export function formatWhen(iso: string, withDate: boolean): string {
  const date = new Date(iso);
  const day = withDate
    ? new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short' }).format(date)
    : new Intl.DateTimeFormat(locale(), { weekday: 'short' }).format(date);
  return `${day} ${formatClock(iso)}`;
}

export function formatMonth(key: string): string {
  const [y, m] = key.split('-').map(Number);
  const name = new Intl.DateTimeFormat(locale(), { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)));
  return name.charAt(0).toLocaleUpperCase(locale()) + name.slice(1);
}
