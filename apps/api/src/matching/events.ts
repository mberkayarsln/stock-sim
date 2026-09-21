import { Quote } from '../marketdata/provider/market-data-provider.interface';
import { OrderSide } from '@prisma/client';

export const PRICE_SNAPSHOT = 'price.snapshot';
export const ORDER_FILLED = 'order.filled';

export interface PriceSnapshotEvent {
  instrumentId: string;
  quote: Quote;
}

export interface OrderFilledEvent {
  orderId: string;
  userId: string;
  instrumentId: string;
  side: OrderSide;
  fillPrice: string;
  quantity: string;
  commission: string;
  realizedPnl: string | null;
}
