export const PRICE_ALERT_TRIGGERED = 'price-alert.triggered';

export interface PriceAlertTriggeredEvent {
  alertId: string;
  userId: string;
}
