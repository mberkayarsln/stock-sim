import { Order } from '@prisma/client';

export interface OrderView {
  id: string;
  instrumentId: string;
  side: string;
  type: string;
  timeInForce: string;
  quantity: string;
  limitPrice: string | null;
  status: string;
  filledPrice: string | null;
  filledQuantity: string | null;
  commission: string | null;
  realizedPnl: string | null;
  rejectReason: string | null;
  createdAt: string;
  filledAt: string | null;
  cancelledAt: string | null;
}

export function toOrderView(order: Order): OrderView {
  return {
    id: order.id,
    instrumentId: order.instrumentId,
    side: order.side,
    type: order.type,
    timeInForce: order.timeInForce,
    quantity: order.quantity.toString(),
    limitPrice: order.limitPrice ? order.limitPrice.toString() : null,
    status: order.status,
    filledPrice: order.filledPrice ? order.filledPrice.toString() : null,
    filledQuantity: order.filledQuantity
      ? order.filledQuantity.toString()
      : null,
    commission: order.commission ? order.commission.toString() : null,
    realizedPnl: order.realizedPnl ? order.realizedPnl.toString() : null,
    rejectReason: order.rejectReason,
    createdAt: order.createdAt.toISOString(),
    filledAt: order.filledAt ? order.filledAt.toISOString() : null,
    cancelledAt: order.cancelledAt ? order.cancelledAt.toISOString() : null,
  };
}
