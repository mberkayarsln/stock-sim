export interface AlpacaTrade {
  t: string;
  p: number;
  s: number;
  x: string;
}

export interface AlpacaLatestTradeResponse {
  symbol: string;
  trade: AlpacaTrade;
}

export interface AlpacaLatestTradesResponse {
  trades: Record<string, AlpacaTrade>;
}

export interface AlpacaHistoricalTradesResponse {
  symbol: string;
  trades: AlpacaTrade[] | null;
  next_page_token: string | null;
}

export interface AlpacaBar {
  t: string;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

export interface AlpacaBarsResponse {
  symbol: string;
  bars: AlpacaBar[] | null;
  next_page_token: string | null;
}
