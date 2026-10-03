import { Order, OrderStatus, Prisma } from '@prisma/client';
import { PrismaTx } from '../common/prisma/transaction';

const OPEN_STATUSES: OrderStatus[] = [OrderStatus.NEW, OrderStatus.PENDING];

export class OrderNoLongerOpenError extends Error {
  constructor(readonly orderId: string) {
    super(`Order ${orderId} is no longer open`);
  }
}

export async function transitionOpenOrder(
  tx: PrismaTx,
  orderId: string,
  data: Prisma.OrderUpdateManyMutationInput,
): Promise<Order> {
  const { count } = await tx.order.updateMany({ where: { id: orderId, status: { in: OPEN_STATUSES } }, data });
  if (count === 0) {
    throw new OrderNoLongerOpenError(orderId);
  }
  return tx.order.findUniqueOrThrow({ where: { id: orderId } });
}
