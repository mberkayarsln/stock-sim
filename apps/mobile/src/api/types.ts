export type Currency = 'USD' | 'TRY' | 'EUR';
export type InstrumentType = 'STOCK' | 'ETF' | 'FUND';

export interface InstrumentView {
  id: string;
  exchange: string;
  symbol: string;
  mic: string;
  type: InstrumentType;
  currency: Currency;
  name: string;
}

export type WatchlistItemView = InstrumentView;

export interface QuoteView {
  symbol: string;
  price: string;
  at: string;
}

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
export type OrderStatus = 'NEW' | 'PENDING' | 'FILLED' | 'REJECTED' | 'CANCELLED';

export interface OrderView {
  id: string;
  instrumentId: string;
  symbol: string;
  exchange: string;
  currency: Currency;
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

export interface CurrencyBucket {
  currency: Currency;
  cash: string;
  reserved: string;
  positionsValue: string;
  equity: string;
  unrealizedPnl: string;
}

export interface PortfolioSummary {
  byCurrency: CurrencyBucket[];
}

export interface PositionView {
  instrumentId: string;
  symbol: string;
  exchange: string;
  currency: Currency;
  quantity: string;
  avgCost: string;
  price: string | null;
  marketValue: string | null;
  unrealizedPnl: string | null;
}

export interface ProfileView {
  email: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  birthDate: string | null;
}

export interface UpdateProfileInput {
  firstName?: string;
  lastName?: string;
  phone?: string;
  birthDate?: string;
}

export type NotificationKind = 'order' | 'alert' | 'expired' | 'info';

export interface NotificationView {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  read: boolean;
  orderId: string | null;
  createdAt: string;
}
