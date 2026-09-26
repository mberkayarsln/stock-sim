export interface InstrumentView {
  id: string;
  exchange: string;
  symbol: string;
  name: string;
  type: string;
  currency: string;
}

export interface QuotedInstrumentView extends InstrumentView {
  lastPrice: string | null;
  lastPriceAt: string | null;
  change: string | null;
  changePercent: string | null;
}

export type WatchlistItemView = QuotedInstrumentView;
export type InstrumentDetailView = QuotedInstrumentView;

export interface CandleView {
  t: string;
  o: string;
  h: string;
  l: string;
  c: string;
  v: string;
}

export type OrderSide = 'BUY' | 'SELL';
export type OrderType = 'MARKET' | 'LIMIT';
export type TimeInForce = 'DAY' | 'GTC';
export type OrderStatus =
  | 'NEW'
  | 'PENDING'
  | 'FILLED'
  | 'REJECTED'
  | 'CANCELLED';

export interface OrderView {
  id: string;
  instrumentId: string;
  symbol: string | null;
  exchange: string | null;
  currency: string | null;
  side: OrderSide;
  type: OrderType;
  timeInForce: TimeInForce;
  quantity: string;
  limitPrice: string | null;
  status: OrderStatus;
  filledPrice: string | null;
  filledQuantity: string | null;
  commission: string | null;
  realizedPnl: string | null;
  rejectReason: string | null;
  createdAt: string;
  filledAt: string | null;
  cancelledAt: string | null;
}

export interface PlaceOrderInput {
  instrumentId: string;
  side: OrderSide;
  type: OrderType;
  timeInForce: TimeInForce;
  quantity: string;
  limitPrice?: string;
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

export interface AppConfig {
  commissionRate: string;
  startingCash: string;
}
