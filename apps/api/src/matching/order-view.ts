import { Currency, InstrumentType, OrderSide, OrderStatus, OrderType, TimeInForce } from '@prisma/client';
import { OptionTerms } from '../instrument/instrument.view';

export interface OrderView {
  id: string;
  instrumentId: string;
  symbol: string;
  exchange: string;
  currency: Currency;
  instrumentType: InstrumentType;
  multiplier: number;
  option: OptionTerms | null;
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
