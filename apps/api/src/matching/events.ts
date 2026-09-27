export const ORDER_FILLED = 'order.filled';

export interface OrderFilledEvent {
  orderId: string;
  userId: string;
}
