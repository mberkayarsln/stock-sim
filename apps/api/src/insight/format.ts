import { Prisma } from '@prisma/client';
import { Language } from '../common/i18n/language';

export function formatPct(value: Prisma.Decimal, lang: Language): string {
  const text = value.abs().toDecimalPlaces(1).toFixed(1);
  const trimmed = text.endsWith('.0') ? text.slice(0, -2) : text;
  return lang === 'tr' ? `%${trimmed.replace('.', ',')}` : `${trimmed}%`;
}
