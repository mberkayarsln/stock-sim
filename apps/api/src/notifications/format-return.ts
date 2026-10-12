import { Prisma } from '@prisma/client';
import { Language } from '../common/i18n/language';

export function returnDecimals(abs: number): number {
  if (abs === 0) return 2;
  if (abs >= 1) return 1;
  return Math.min(6, Math.max(2, -Math.floor(Math.log10(abs)) + 1));
}

export function formatReturn(value: Prisma.Decimal, lang: Language): string {
  const places = returnDecimals(Number(value.abs().toString()));
  const rounded = value.toDecimalPlaces(places, Prisma.Decimal.ROUND_HALF_UP);
  const sign = value.greaterThan(0) ? '+' : value.lessThan(0) ? '−' : '';
  const digits = rounded.abs().toFixed(places);
  return lang === 'tr' ? `${sign}%${digits.replace('.', ',')}` : `${sign}${digits}%`;
}
