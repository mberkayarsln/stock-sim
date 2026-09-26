import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useOrders } from '@/api/hooks';
import { OrderStatus } from '@/api/types';
import { useToast } from '@/components/toast';
import { formatNumber } from '@/format/money';

export function OrdersWatcher() {
  const qc = useQueryClient();
  const { data } = useOrders();
  const toast = useToast();
  const prev = useRef<Map<string, OrderStatus> | null>(null);

  useEffect(() => {
    const orders = data ?? [];
    const prevMap = prev.current;

    if (prevMap) {
      let changed = false;
      for (const o of orders) {
        const was = prevMap.get(o.id);
        if (was !== 'PENDING') {
          continue;
        }
        if (o.status === 'FILLED') {
          const side = o.side === 'BUY' ? 'Alış' : 'Satış';
          const price = o.filledPrice ? formatNumber(o.filledPrice) : '';
          toast.show(
            `${side} gerçekleşti · ${o.filledQuantity ?? o.quantity} adet${
              price ? ` @ ${price}` : ''
            }`,
          );
          changed = true;
        } else if (o.status === 'REJECTED') {
          toast.show(
            `Emir reddedildi${o.rejectReason ? `: ${o.rejectReason}` : ''}`,
          );
          changed = true;
        } else if (o.status === 'CANCELLED') {
          changed = true;
        }
      }
      if (changed) {
        qc.invalidateQueries({ queryKey: ['portfolio'] });
        qc.invalidateQueries({ queryKey: ['positions'] });
        qc.invalidateQueries({ queryKey: ['watchlist'] });
      }
    }

    prev.current = new Map(orders.map((o) => [o.id, o.status]));
  }, [data, qc, toast]);

  return null;
}
