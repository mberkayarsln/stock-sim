import { currentLanguage } from '@/i18n';
import { MONTHS } from './date';
import { formatNumber } from './money';
import { OptionTerms } from '@/api/types';

const ET_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' });

export function isOccSymbol(symbol: string | undefined): boolean {
  return !!symbol && /^[A-Z.]{1,6}\d{6}[CP]\d{8}$/.test(symbol);
}

export function expirationLabel(iso: string): string {
  const [, m, d] = iso.split('-').map(Number);
  const month = MONTHS[currentLanguage()][m - 1];
  return currentLanguage() === 'tr' ? `${d} ${month}` : `${month} ${d}`;
}

export function strikeLabel(strike: string | number): string {
  const n = Number(strike);
  return `$${formatNumber(n, Number.isInteger(n) ? 0 : 2)}`;
}

export function contractLabel(terms: OptionTerms): string {
  return `${strikeLabel(terms.strike)} ${terms.type === 'CALL' ? 'Call' : 'Put'} · ${expirationLabel(terms.expiration)}`;
}

export function optionTitle(terms: OptionTerms): string {
  return `${terms.underlying} ${contractLabel(terms)}`;
}

export function daysToExpiration(expiration: string, now = new Date()): number {
  const today = ET_DAY.format(now);
  return Math.max(0, Math.round((Date.parse(`${expiration}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000));
}

export function breakEven(terms: OptionTerms, premium: number): number {
  return terms.type === 'CALL' ? Number(terms.strike) + premium : Number(terms.strike) - premium;
}
