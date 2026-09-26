export interface PositionView {
  instrumentId: string;
  exchange: string;
  symbol: string;
  name: string;
  currency: string;
  quantity: string;
  avgCost: string;
  currentPrice: string | null;
  marketValue: string | null;
  unrealizedPnl: string | null;
  unrealizedPct: string | null;
  valued: boolean;
}

export interface CurrencySummary {
  currency: string;
  cost: string;
  marketValue: string;
  unrealizedPnl: string;
  realizedPnl: string;
  todayPnl: string;
  cash: string;
  equity: string;
  valuedCount: number;
  unvaluedCount: number;
  unvaluedSymbols: string[];
  complete: boolean;
}

export interface PortfolioSummary {
  byCurrency: CurrencySummary[];
}
