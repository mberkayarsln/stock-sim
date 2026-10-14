import { Currency } from '@prisma/client';

export interface PositionView {
  instrumentId: string;
  symbol: string;
  exchange: string;
  currency: Currency;
  quantity: string;
  available: string;
  avgCost: string;
  price: string | null;
  marketValue: string | null;
  unrealizedPnl: string | null;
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
