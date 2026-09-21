const EXCHANGE_TO_MIC: Record<string, string> = {
  NASDAQ: 'XNAS',
  NYSE: 'XNYS',
  ARCA: 'ARCX',
  AMEX: 'XASE',
  BATS: 'BATS',
  OTC: 'OTCM',
};

export function toMic(exchange: string): string | null {
  return EXCHANGE_TO_MIC[exchange.trim().toUpperCase()] ?? null;
}
