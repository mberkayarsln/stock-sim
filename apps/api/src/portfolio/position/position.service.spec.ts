import { Decimal } from 'decimal.js';
import { Prisma } from '@prisma/client';
import { PositionService } from './position.service';

const pd = (v: string) => new Prisma.Decimal(v);

function txWith(position: any) {
  return {
    position: {
      findUnique: jest.fn().mockResolvedValue(position),
      create: jest.fn().mockResolvedValue({}),
      update: jest.fn().mockResolvedValue({}),
    },
  };
}

describe('PositionService', () => {
  const svc = new PositionService();

  it('returns zeroed snapshot when no position', async () => {
    const tx = txWith(null);
    const snap = await svc.get(tx as any, 'u1', 'i1');
    expect(snap.quantity.isZero()).toBe(true);
    expect(snap.avgCost.isZero()).toBe(true);
  });

  it('availableToSell subtracts reserved', async () => {
    const tx = txWith({ quantity: pd('10'), avgCost: pd('5'), reserved: pd('3') });
    const avail = await svc.availableToSell(tx as any, 'u1', 'i1');
    expect(avail.equals(new Decimal('7'))).toBe(true);
  });

  it('applyBuy creates a new position at fill price', async () => {
    const tx = txWith(null);
    await svc.applyBuy(tx as any, 'u1', 'i1', new Decimal('10'), new Decimal('100'));
    expect(tx.position.create).toHaveBeenCalledTimes(1);
    const data = tx.position.create.mock.calls[0][0].data;
    expect(data.avgCost.toString()).toBe('100');
  });

  it('applyBuy recomputes weighted average on existing position', async () => {
    const tx = txWith({ quantity: pd('10'), avgCost: pd('100'), reserved: pd('0') });
    await svc.applyBuy(tx as any, 'u1', 'i1', new Decimal('10'), new Decimal('120'));
    const data = tx.position.update.mock.calls[0][0].data;
    expect(data.avgCost.toString()).toBe('110');
    expect(data.quantity.increment.toString()).toBe('10');
  });

  it('applySell returns realized pnl and decrements quantity', async () => {
    const tx = txWith({ quantity: pd('10'), avgCost: pd('100'), reserved: pd('5') });
    const realized = await svc.applySell(
      tx as any,
      'u1',
      'i1',
      new Decimal('5'),
      new Decimal('120'),
      new Decimal('0.6'),
      true,
    );
    expect(realized.equals(new Decimal('99.4'))).toBe(true);
    const data = tx.position.update.mock.calls[0][0].data;
    expect(data.quantity.decrement.toString()).toBe('5');
    expect(data.reserved.decrement.toString()).toBe('5');
  });

  it('applySell without reserved does not touch reserved', async () => {
    const tx = txWith({ quantity: pd('10'), avgCost: pd('100'), reserved: pd('0') });
    await svc.applySell(
      tx as any,
      'u1',
      'i1',
      new Decimal('5'),
      new Decimal('120'),
      new Decimal('0'),
      false,
    );
    const data = tx.position.update.mock.calls[0][0].data;
    expect(data.reserved).toBeUndefined();
  });

  it('applySell throws when no position exists', async () => {
    const tx = txWith(null);
    await expect(
      svc.applySell(
        tx as any,
        'u1',
        'i1',
        new Decimal('5'),
        new Decimal('120'),
        new Decimal('0'),
        false,
      ),
    ).rejects.toThrow();
  });
});
