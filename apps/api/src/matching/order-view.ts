import { Currency, OrderSide, OrderStatus, OrderType, TimeInForce } from '@prisma/client';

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
