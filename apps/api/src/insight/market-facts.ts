import { Prisma } from '@prisma/client';
import { Candle } from '../marketdata/domain/candle';
import { D, ZERO } from '../common/prisma/decimal';
import { MarketFacts } from './insight.types';

const HUNDRED = D(100);

const nyDate = (date: Date): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

const average = (values: Prisma.Decimal[]): Prisma.Decimal =>
  values.reduce((sum, v) => sum.plus(v), ZERO).dividedBy(values.length);

export function computeMarketFacts(
  symbol: string,
  price: Prisma.Decimal,
  daily: Candle[],
  now: Date = new Date(),
): MarketFacts | null {
  const complete = daily.length > 0 && nyDate(daily[daily.length - 1].t) === nyDate(now) ? daily.slice(0, -1) : daily;
  if (complete.length < 21) {
    return null;
  }

  let high52 = price;
  let low52 = price;
  for (const candle of daily) {
    if (candle.h.greaterThan(high52)) high52 = candle.h;
    if (candle.l.lessThan(low52)) low52 = candle.l;
  }

  const span = high52.minus(low52);
  const rangePosition = span.isZero() ? D('0.5') : price.minus(low52).dividedBy(span);
  const fromHighPct = high52.isZero() ? ZERO : high52.minus(price).dividedBy(high52).times(HUNDRED);

  const sma5 = average(complete.slice(-5).map((c) => c.c));
  const vsSma5Pct = sma5.isZero() ? ZERO : price.minus(sma5).dividedBy(sma5).times(HUNDRED);

  const last = complete[complete.length - 1];
  const avgVolume20 = average(complete.slice(-21, -1).map((c) => c.v));
  const volumeRatio = avgVolume20.isZero() ? D(1) : last.v.dividedBy(avgVolume20);

  return {
    symbol: symbol.toUpperCase(),
    price,
    high52,
    low52,
    rangePosition,
    fromHighPct,
    sma5,
    vsSma5Pct,
    lastVolume: last.v,
    avgVolume20,
    volumeRatio,
  };
}
