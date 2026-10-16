import { CandleView } from '@/api/types';
import { Timeframe } from './timeframe';

type Bucket = { kind: 'fixed'; ms: number } | { kind: 'day' } | { kind: 'week' };

const MINUTE = 60_000;
const DAY_MS = 24 * 60 * MINUTE;

const BUCKETS: Record<Timeframe, Bucket> = {
  '1G': { kind: 'fixed', ms: 5 * MINUTE },
  '1H': { kind: 'fixed', ms: 60 * MINUTE },
  '1A': { kind: 'day' },
  '3A': { kind: 'day' },
  '1Y': { kind: 'day' },
  '5Y': { kind: 'week' },
};

const ET_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' });

function etDay(ms: number): string {
  return ET_DAY.format(new Date(ms));
}

function etWeek(ms: number): string {
  const day = Date.parse(`${etDay(ms)}T00:00:00Z`);
  const weekday = (new Date(day).getUTCDay() + 6) % 7;
  return new Date(day - weekday * DAY_MS).toISOString().slice(0, 10);
}

function sameBucket(startMs: number, tickMs: number, bucket: Bucket): boolean {
  if (bucket.kind === 'fixed') return tickMs < startMs + bucket.ms;
  if (bucket.kind === 'day') return etDay(startMs) === etDay(tickMs);
  return etWeek(startMs) === etWeek(tickMs);
}

function bucketStart(tickMs: number, bucket: Bucket): number {
  return bucket.kind === 'fixed' ? Math.floor(tickMs / bucket.ms) * bucket.ms : tickMs;
}

export function applyTick(candles: CandleView[], price: string, at: string, timeframe: Timeframe): CandleView[] {
  const last = candles[candles.length - 1];
  const tickMs = Date.parse(at);
  const value = Number(price);
  if (!last || Number.isNaN(tickMs) || !(value > 0)) return candles;
  const lastMs = Date.parse(last.t);
  if (tickMs < lastMs) return candles;
  const bucket = BUCKETS[timeframe];
  if (sameBucket(lastMs, tickMs, bucket)) {
    const high = value > Number(last.h) ? price : last.h;
    const low = value < Number(last.l) ? price : last.l;
    if (last.c === price && high === last.h && low === last.l) return candles;
    return [...candles.slice(0, -1), { ...last, c: price, h: high, l: low }];
  }
  return [...candles, { t: new Date(bucketStart(tickMs, bucket)).toISOString(), o: price, h: price, l: price, c: price, v: '0' }];
}
