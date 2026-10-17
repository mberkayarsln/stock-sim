export const ORDER_FILLED = 'order.filled';
export const ORDER_REJECTED = 'order.rejected';
export const ORDER_EXPIRED = 'order.expired';
export const OPTION_EXPIRED = 'option.expired';
export const ACCOUNT_RESET = 'account.reset';

export interface OrderEvent {
  orderId: string;
  userId: string;
}

export interface OrderFilledEvent extends OrderEvent {
  settlement?: boolean;
}

export interface AccountResetEvent {
  userId: string;
}
