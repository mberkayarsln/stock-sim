const MINUS = '−';

const SYMBOLS: Record<string, string> = {
  USD: '$',
  TRY: '₺',
  EUR: '€',
};

export function currencySymbol(currency: string): string {
  return SYMBOLS[currency] ?? `${currency} `;
}

export function formatNumber(value: string | number, decimals = 2): string {
  const n = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(n)) {
    return '—';
  }
  const fixed = Math.abs(n).toFixed(decimals);
  const [int, dec] = fixed.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return dec ? `${grouped},${dec}` : grouped;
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
  return `${sign}%${formatNumber(n)}`;
}

export type Direction = 'up' | 'down' | 'flat';

export function direction(value: string | number): Direction {
  const n = typeof value === 'string' ? Number(value) : value;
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
