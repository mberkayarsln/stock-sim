import { EventEmitter2 } from '@nestjs/event-emitter';
import { PriceAlert } from '@prisma/client';
import { D } from '../common/prisma/decimal';
import { PrismaService } from '../prisma/prisma.service';
import { MarketSubscriptions } from '../marketdata/market-subscriptions.service';
import { PRICE_ALERT_TRIGGERED } from './events';
import { PriceAlertBook, alertReached } from './price-alert-book';

const createdAt = new Date('2026-10-01T14:00:00Z');
const after = new Date('2026-10-01T14:05:00Z');

function alert(overrides: Partial<PriceAlert> = {}): PriceAlert {
  return { id: 'a1', userId: 'u1', instrumentId: 'i1', direction: 'ABOVE', targetPrice: D('100'), createdAt, triggeredAt: null, triggeredPrice: null, ...overrides } as PriceAlert;
}

function setup() {
  let triggered = false;
  const prisma = {
    priceAlert: {
      updateMany: jest.fn(async () => {
        if (triggered) return { count: 0 };
        triggered = true;
        return { count: 1 };
      }),
    },
  };
  const subscriptions = { hold: jest.fn(), release: jest.fn() };
  const emitter = new EventEmitter2();
  const fired = jest.fn();
  emitter.on(PRICE_ALERT_TRIGGERED, fired);
  const book = new PriceAlertBook(prisma as unknown as PrismaService, subscriptions as unknown as MarketSubscriptions, emitter);
  return { prisma, subscriptions, fired, book };
}

describe('alertReached', () => {
  it('compares in the alert direction', () => {
    expect(alertReached(alert(), D('100'))).toBe(true);
    expect(alertReached(alert(), D('99.99'))).toBe(false);
    expect(alertReached(alert({ direction: 'BELOW' }), D('100'))).toBe(true);
    expect(alertReached(alert({ direction: 'BELOW' }), D('100.01'))).toBe(false);
  });
});

describe('PriceAlertBook', () => {
  it('subscribes while an alert is active and fires once', async () => {
    const { prisma, subscriptions, fired, book } = setup();
    book.add(alert(), 'abc');
    expect(subscriptions.hold).toHaveBeenCalledWith('ABC');

    await Promise.all([
      book.onTick({ symbol: 'ABC', price: D('101'), at: after }),
      book.onTick({ symbol: 'ABC', price: D('102'), at: after }),
    ]);

    expect(prisma.priceAlert.updateMany).toHaveBeenCalledTimes(1);
    expect(fired).toHaveBeenCalledTimes(1);
    expect(fired).toHaveBeenCalledWith({ alertId: 'a1', userId: 'u1' });
    expect(subscriptions.release).toHaveBeenCalledWith('ABC');
  });

  it('ignores prices from before the alert was created', async () => {
    const { fired, book } = setup();
    book.add(alert(), 'ABC');
    await book.onTick({ symbol: 'ABC', price: D('150'), at: createdAt });
    expect(fired).not.toHaveBeenCalled();
  });

  it('does nothing when the target is not reached', async () => {
    const { prisma, book } = setup();
    book.add(alert(), 'ABC');
    await book.onTick({ symbol: 'ABC', price: D('99'), at: after });
    expect(prisma.priceAlert.updateMany).not.toHaveBeenCalled();
  });
});
