const EXCHANGE_TO_MIC: Record<string, string> = {
  NASDAQ: 'XNAS',
  NYSE: 'XNYS',
  ARCA: 'ARCX',
  NYSEARCA: 'ARCX',
  AMEX: 'XASE',
  NYSEAMERICAN: 'XASE',
  BATS: 'BATS',
  CBOE: 'XCBO',
  IEX: 'IEXG',
  OTC: 'OTCM',
  OPRA: 'OPRA',
};

export const UNKNOWN_MIC = 'XXXX';

export function micForExchange(exchange: string): string {
  return EXCHANGE_TO_MIC[exchange.trim().toUpperCase()] ?? UNKNOWN_MIC;
}
