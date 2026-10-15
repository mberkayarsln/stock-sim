import { Currency, InstrumentType } from '@prisma/client';
import { OptionTerms } from '../instrument/instrument.view';

export interface PositionView {
  instrumentId: string;
  symbol: string;
  exchange: string;
  currency: Currency;
  instrumentType: InstrumentType;
  multiplier: number;
  option: OptionTerms | null;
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
