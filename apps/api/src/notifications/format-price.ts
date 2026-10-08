import { Prisma } from '@prisma/client';
import { Language } from '../common/i18n/language';

export function formatPrice(value: Prisma.Decimal, lang: Language): string {
  const [int, dec] = value.toFixed(2, Prisma.Decimal.ROUND_HALF_UP).split('.');
  const group = lang === 'tr' ? '.' : ',';
  const decimal = lang === 'tr' ? ',' : '.';
  return `${int.replace(/\B(?=(\d{3})+(?!\d))/g, group)}${decimal}${dec}`;
}
