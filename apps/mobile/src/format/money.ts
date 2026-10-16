import { currentLanguage } from '@/i18n';

const MINUS = '−';

const SYMBOLS: Record<string, string> = {
  USD: '$',
  TRY: '₺',
  EUR: '€',
};

export function currencySymbol(currency: string): string {
  return SYMBOLS[currency] ?? `${currency} `;
}

function fixedFromString(value: string, decimals: number): string | null {
  const match = /^[-+]?(\d+)(?:\.(\d+))?$/.exec(value.trim());
  if (!match) return null;
  const [, int, frac = ''] = match;
  const scaled = BigInt(int + frac.padEnd(decimals + 1, '0').slice(0, decimals + 1));
  const digits = ((scaled + BigInt(5)) / BigInt(10)).toString().padStart(decimals + 1, '0');
  return decimals === 0 ? digits : `${digits.slice(0, -decimals)}.${digits.slice(-decimals)}`;
}

export function formatNumber(value: string | number, decimals = 2): string {
  const n = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(n)) {
    return '—';
  }
  const { group, decimal } = separators();
  const fixed = (typeof value === 'string' ? fixedFromString(value, decimals) : null) ?? Math.abs(n).toFixed(decimals);
  const [int, dec] = fixed.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, group);
  return dec ? `${grouped}${decimal}${dec}` : grouped;
}

export function separators(): { group: string; decimal: string } {
  return currentLanguage() === 'tr' ? { group: '.', decimal: ',' } : { group: ',', decimal: '.' };
}

export function splitDecimal(formatted: string): [string, string] {
  const { decimal } = separators();
  const i = formatted.lastIndexOf(decimal);
  return i < 0 ? [formatted, ''] : [formatted.slice(0, i), formatted.slice(i + 1)];
}

export function pct(formatted: string): string {
  return currentLanguage() === 'tr' ? `%${formatted}` : `${formatted}%`;
}

export function formatMoney(
  value: string | number,
  currency: string,
  opts: { signed?: boolean } = {},
): string {
  const n = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(n)) {
    return '—';
  }
  const sym = currencySymbol(currency);
  const sign = signPrefix(n, opts.signed);
  return `${sign}${sym}${formatNumber(n)}`;
}

export function formatPercent(
  value: string | number,
  opts: { signed?: boolean } = {},
): string {
  const n = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(n)) {
    return '—';
  }
  const sign = signPrefix(n, opts.signed);
  return `${sign}${pct(formatNumber(n))}`;
}

export type Direction = 'up' | 'down' | 'flat';

export function direction(value: string | number, decimals?: number): Direction {
  const raw = typeof value === 'string' ? Number(value) : value;
  const n = decimals === undefined ? raw : Number(raw.toFixed(decimals));
  if (!Number.isFinite(n) || n === 0) {
    return 'flat';
  }
  return n > 0 ? 'up' : 'down';
}

function signPrefix(n: number, signed?: boolean): string {
  if (signed) {
    if (n > 0) return '+';
    if (n < 0) return MINUS;
    return '';
  }
  return n < 0 ? MINUS : '';
}

export function directionSign(dir: Direction): string {
  return dir === 'up' ? '+' : dir === 'down' ? '−' : '';
}
