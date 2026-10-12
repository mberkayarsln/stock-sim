import { Prisma } from '@prisma/client';
import { Language } from '../common/i18n/language';

export function formatReturn(value: Prisma.Decimal, lang: Language): string {
  const rounded = value.toDecimalPlaces(1, Prisma.Decimal.ROUND_HALF_UP);
  const sign = rounded.greaterThan(0) ? '+' : rounded.lessThan(0) ? '−' : '';
  const digits = rounded.abs().toFixed(1);
  return lang === 'tr' ? `${sign}%${digits.replace('.', ',')}` : `${sign}${digits}%`;
}
