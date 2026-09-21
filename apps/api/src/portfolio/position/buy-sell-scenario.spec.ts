import { Decimal } from 'decimal.js';
import { Prisma } from '@prisma/client';
import { PositionService } from './position.service';

function statefulTx() {
  let pos: {
    quantity: Prisma.Decimal;
    avgCost: Prisma.Decimal;
    reserved: Prisma.Decimal;
  } | null = null;

  return {
    store: () => pos,
    position: {
      findUnique: async () => pos,
      create: async ({ data }: any) => {
        pos = {
          quantity: data.quantity,
          avgCost: data.avgCost,
          reserved: new Prisma.Decimal(0),
        };
        return pos;
      },
      update: async ({ data }: any) => {
        if (!pos) throw new Error('no position');
        if (data.quantity?.increment) {
          pos.quantity = pos.quantity.plus(data.quantity.increment);
        }
        if (data.quantity?.decrement) {
          pos.quantity = pos.quantity.minus(data.quantity.decrement);
        }
        if (data.avgCost) {
          pos.avgCost = data.avgCost;
        }
        if (data.reserved?.decrement) {
          pos.reserved = pos.reserved.minus(data.reserved.decrement);
        }
        return pos;
      },
    },
  };
}

describe('buy then sell scenario (FILL_SPEC formulas)', () => {
  it('buy 10 @ $100, sell 5 @ $120 (commission rate 0.001)', async () => {
    const svc = new PositionService();
    const tx = statefulTx();

    await svc.applyBuy(tx as any, 'u1', 'i1', new Decimal('10'), new Decimal('100'));

    expect(tx.store()!.quantity.toString()).toBe('10');
    expect(tx.store()!.avgCost.toString()).toBe('100');

    const commission = new Decimal('120').times('5').times('0.001');
    expect(commission.toString()).toBe('0.6');

    const realized = await svc.applySell(
      tx as any,
      'u1',
      'i1',
      new Decimal('5'),
      new Decimal('120'),
      commission,
      false,
    );

    expect(realized.equals(new Decimal('99.4'))).toBe(true);
    expect(tx.store()!.quantity.toString()).toBe('5');
    expect(tx.store()!.avgCost.toString()).toBe('100');
  });
});
