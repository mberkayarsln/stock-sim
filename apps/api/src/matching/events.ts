export const ORDER_FILLED = 'order.filled';
export const ORDER_REJECTED = 'order.rejected';
export const ORDER_EXPIRED = 'order.expired';

export interface OrderEvent {
  orderId: string;
  userId: string;
}

export type OrderFilledEvent = OrderEvent;
