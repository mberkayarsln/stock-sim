import { PriceAlert } from '@prisma/client';

export interface PriceAlertView {
  id: string;
  instrumentId: string;
  direction: 'ABOVE' | 'BELOW';
  targetPrice: string;
  createdAt: string;
}

export function toPriceAlertView(alert: PriceAlert): PriceAlertView {
  return {
    id: alert.id,
    instrumentId: alert.instrumentId,
    direction: alert.direction,
    targetPrice: alert.targetPrice.toString(),
    createdAt: alert.createdAt.toISOString(),
  };
}
