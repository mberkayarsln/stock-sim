import { OrderSide, OrderStatus, OrderType, TimeInForce } from '@prisma/client';
import { Prisma } from '@prisma/client';
import { OrderService } from './order.service';
import { OrderController } from './order.controller';

const user = { userId: 'u1', supabaseId: 's1', email: 'a@b.com' };

function orderRow(over: any = {}) {
  return {
    id: 'o1',
    instrumentId: 'i1',
    side: OrderSide.BUY,
    type: OrderType.MARKET,
    timeInForce: TimeInForce.DAY,
    quantity: new Prisma.Decimal('10'),
    limitPrice: null,
    status: OrderStatus.PENDING,
    filledPrice: null,
    filledQuantity: null,
    commission: null,
    realizedPnl: null,
    rejectReason: null,
    createdAt: new Date('2026-09-16T14:00:00Z'),
    filledAt: null,
    cancelledAt: null,
    ...over,
  };
}

function setup() {
  const service = {
    place: jest.fn().mockResolvedValue(orderRow()),
    cancel: jest.fn().mockResolvedValue(orderRow({ status: OrderStatus.CANCELLED })),
    listOrders: jest.fn().mockResolvedValue([orderRow()]),
  } as unknown as OrderService;
  return { controller: new OrderController(service), service };
}

describe('OrderController', () => {
  it('places an order and returns a serialized view', async () => {
    const { controller, service } = setup();
    const view = await controller.place(user as any, {
      instrumentId: 'i1',
      side: OrderSide.BUY,
      type: OrderType.MARKET,
      timeInForce: TimeInForce.DAY,
      quantity: '10',
    });
    expect(service.place).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'u1', quantity: '10' }),
    );
    expect(view.quantity).toBe('10');
    expect(view.status).toBe('PENDING');
    expect(view.createdAt).toBe('2026-09-16T14:00:00.000Z');
  });

  it('cancels an order', async () => {
    const { controller, service } = setup();
    const view = await controller.cancel(user as any, 'o1');
    expect(service.cancel).toHaveBeenCalledWith('u1', 'o1');
    expect(view.status).toBe('CANCELLED');
  });

  it('lists with a valid status filter', async () => {
    const { controller, service } = setup();
    await controller.list(user as any, 'PENDING');
    expect(service.listOrders).toHaveBeenCalledWith('u1', OrderStatus.PENDING);
  });

  it('rejects an invalid status filter', async () => {
    const { controller } = setup();
    await expect(controller.list(user as any, 'BOGUS')).rejects.toThrow(
      'Invalid status filter',
    );
  });

  it('lists without a filter', async () => {
    const { controller, service } = setup();
    await controller.list(user as any, undefined);
    expect(service.listOrders).toHaveBeenCalledWith('u1', undefined);
  });
});
