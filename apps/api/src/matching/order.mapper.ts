import { Instrument, Order } from '@prisma/client';
import { OrderView } from './order-view';
import { optionTermsOf } from '../instrument/instrument.mapper';

type OrderWithInstrument = Order & { instrument: Instrument };

export function toOrderView(order: OrderWithInstrument): OrderView {
  return {
    id: order.id,
    instrumentId: order.instrumentId,
    symbol: order.instrument.symbol,
    exchange: order.instrument.exchange,
    currency: order.instrument.currency,
    instrumentType: order.instrument.type,
    multiplier: order.instrument.multiplier,
    option: optionTermsOf(order.instrument),
    side: order.side,
    type: order.type,
    timeInForce: order.timeInForce,
    quantity: order.quantity.toString(),
    limitPrice: order.limitPrice ? order.limitPrice.toString() : null,
    status: order.status,
    filledPrice: order.filledPrice ? order.filledPrice.toString() : null,
    filledQuantity: order.filledQuantity ? order.filledQuantity.toString() : null,
    commission: order.commission ? order.commission.toString() : null,
    realizedPnl: order.realizedPnl ? order.realizedPnl.toString() : null,
    rejectReason: order.rejectReason,
    createdAt: order.createdAt.toISOString(),
    filledAt: order.filledAt ? order.filledAt.toISOString() : null,
    cancelledAt: order.cancelledAt ? order.cancelledAt.toISOString() : null,
  };
}
