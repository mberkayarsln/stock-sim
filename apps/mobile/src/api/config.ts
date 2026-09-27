export const STARTING_CASH = 100000;
export const COMMISSION_RATE = 0.0004;

export const CURRENCY_NAME: Record<string, string> = {
  USD: 'ABD Doları',
  TRY: 'Türk Lirası',
  EUR: 'Euro',
};

export function currencyName(currency: string): string {
  return CURRENCY_NAME[currency] ?? currency;
}

export const POPULAR_SYMBOLS = ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'TSLA', 'AMD'];
