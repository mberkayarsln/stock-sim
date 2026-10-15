import { i18n } from '@/i18n';

export const STARTING_CASH = 100000;
export const COMMISSION_RATE = 0.0004;
export const OPTION_COMMISSION = 0.65;
export const OPTION_MULTIPLIER = 100;

export function currencyName(currency: string): string {
  return i18n.t(`currency.${currency}`, { defaultValue: currency });
}

export const POPULAR_SYMBOLS = ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'TSLA', 'AMD'];
