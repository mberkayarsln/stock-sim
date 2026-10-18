import { EntitlementService, planOf } from './entitlement.service';
import { ProRequiredException } from './pro-required.exception';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfig } from '../config/app-config';
import { OrderService } from '../matching/order.service';
import { InsightService } from '../insight/insight.service';
import { AlertsService } from '../alerts/alerts.service';
import { AccountResetService } from '../matching/account-reset.service';
import { ACCOUNT_RESET } from '../matching/events';
import { etDayStart } from '../common/time/et-date';

const now = new Date('2026-10-16T18:00:00Z');

function entitlements(enabled: boolean, expiresAt?: Date): EntitlementService {
  const prisma = { subscription: { findUnique: jest.fn().mockResolvedValue(expiresAt ? { productId: 'com.stocksim.app.pro.yearly', expiresAt, isTrial: false, willRenew: true } : null) } };
  return new EntitlementService(prisma as unknown as PrismaService, { PRO_LIMITS_ENABLED: enabled } as AppConfig);
}

async function feature(promise: Promise<unknown>): Promise<string | null> {
  try {
    await promise;
    return null;
  } catch (error) {
    if (error instanceof ProRequiredException) return (error.getResponse() as { feature: string }).feature;
    throw error;
  }
}

describe('EntitlementService', () => {
  it('limits nobody while the switch is off', async () => {
    expect(await entitlements(false).limited('u1', now)).toBe(false);
  });

  it('limits free users and lets an active subscription through until it expires', async () => {
    expect(await entitlements(true).limited('u1', now)).toBe(true);
    expect(await entitlements(true, new Date('2026-10-20T00:00:00Z')).limited('u1', now)).toBe(false);
    expect(await entitlements(true, new Date('2026-10-15T00:00:00Z')).limited('u1', now)).toBe(true);
  });

  it('limits listed test accounts even while the switch is off', async () => {
    const prisma = {
      subscription: { findUnique: jest.fn().mockResolvedValue(null) },
      user: { findUnique: jest.fn().mockImplementation(({ where }) => Promise.resolve({ email: where.id === 'tester' ? 'Tester@Example.com' : 'other@example.com' })) },
    };
    const service = new EntitlementService(prisma as unknown as PrismaService, { PRO_LIMITS_ENABLED: false, PRO_LIMITS_TEST_USERS: ['tester@example.com'] } as AppConfig);
    expect(await service.limited('tester', now)).toBe(true);
    expect(await service.limited('someone', now)).toBe(false);
  });

  it('reports the subscription status', async () => {
    const status = await entitlements(true, new Date('2026-10-20T00:00:00Z')).status('u1', now);
    expect(status).toEqual({ active: true, plan: 'yearly', trial: false, willRenew: true, expiresAt: '2026-10-20T00:00:00.000Z' });
  });

  it('reads the plan from the product id', () => {
    expect(planOf('com.stocksim.app.pro.monthly')).toBe('monthly');
    expect(planOf('com.stocksim.app.pro.yearly')).toBe('yearly');
    expect(planOf('manual')).toBe('manual');
    expect(planOf('something.else')).toBeNull();
  });
});

describe('free plan limits', () => {
  it('counts option buys from midnight New York time', () => {
    expect(etDayStart(now).toISOString()).toBe('2026-10-16T04:00:00.000Z');
    expect(etDayStart(new Date('2026-12-16T03:00:00Z')).toISOString()).toBe('2026-12-15T05:00:00.000Z');
  });

  it('allows three open or filled option buys a day on the free plan', async () => {
    const service = Object.create(OrderService.prototype) as OrderService;
    const count = jest.fn();
    Object.assign(service, { prisma: { order: { count } }, entitlements: entitlements(true) });
    count.mockResolvedValue(2);
    expect(await feature(service.assertOptionQuota('u1', now))).toBeNull();
    count.mockResolvedValue(3);
    expect(await feature(service.assertOptionQuota('u1', now))).toBe('OPTIONS');
    expect(count).toHaveBeenLastCalledWith({
      where: expect.objectContaining({ userId: 'u1', side: 'BUY', status: { in: ['NEW', 'PENDING', 'FILLED'] }, createdAt: { gte: etDayStart(now) } }),
    });

    Object.assign(service, { entitlements: entitlements(true, new Date('2026-11-01T00:00:00Z')) });
    expect(await feature(service.assertOptionQuota('u1', now))).toBeNull();
  });

  it('charges one analysis per new symbol a day and stops after three', async () => {
    const rows: { symbol: string }[] = [];
    const prisma = {
      insightUsage: {
        findUnique: jest.fn().mockImplementation(({ where }) => Promise.resolve(rows.find((r) => r.symbol === where.userId_day_symbol.symbol) ?? null)),
        count: jest.fn().mockImplementation(() => Promise.resolve(rows.length)),
        upsert: jest.fn().mockImplementation(({ create }) => {
          rows.push({ symbol: create.symbol });
          return Promise.resolve(create);
        }),
      },
    };
    const service = Object.create(InsightService.prototype) as InsightService;
    Object.assign(service, { prisma, entitlements: entitlements(true) });
    const consume = (symbol: string) => (service as unknown as { consume: (u: string, s: string, n: Date) => Promise<void> }).consume('u1', symbol, now);

    for (const symbol of ['AAPL', 'MSFT', 'NVDA', 'AAPL']) expect(await feature(consume(symbol))).toBeNull();
    expect(await feature(consume('TSLA'))).toBe('AI');
    expect(rows.map((r) => r.symbol)).toEqual(['AAPL', 'MSFT', 'NVDA']);
  });

  it('caps active price alerts at three on the free plan', async () => {
    const service = Object.create(AlertsService.prototype) as AlertsService;
    Object.assign(service, {
      prisma: { priceAlert: { count: jest.fn().mockResolvedValue(3) } },
      instruments: { findById: jest.fn().mockResolvedValue({ id: 'i1', symbol: 'AAPL' }) },
      entitlements: entitlements(true),
    });
    expect(await feature(service.create('u1', { instrumentId: 'i1', direction: 'ABOVE', targetPrice: '200' }))).toBe('ALERTS');
  });
});

describe('AccountResetService', () => {
  function setup(limited: boolean) {
    const tx = { order: { deleteMany: jest.fn() } };
    const prisma = {
      order: { findMany: jest.fn().mockResolvedValue([{ id: 'o1' }]) },
      $transaction: jest.fn().mockImplementation((fn: (t: typeof tx) => Promise<void>) => fn(tx)),
    };
    const cash = { resetWithin: jest.fn() };
    const positions = { clearWithin: jest.fn() };
    const book = { remove: jest.fn() };
    const emitter = { emit: jest.fn() };
    const service = new AccountResetService(
      prisma as never,
      { STARTING_CASH: 100000 } as AppConfig,
      entitlements(limited),
      cash as never,
      positions as never,
      book as never,
      emitter as never,
    );
    return { service, tx, cash, positions, book, emitter };
  }

  it('wipes orders and positions, restores the starting cash and announces it', async () => {
    const { service, tx, cash, positions, book, emitter } = setup(false);
    await service.reset('u1');
    expect(tx.order.deleteMany).toHaveBeenCalledWith({ where: { userId: 'u1' } });
    expect(positions.clearWithin).toHaveBeenCalledWith(tx, 'u1');
    expect(cash.resetWithin.mock.calls[0][3].toString()).toBe('100000');
    expect(book.remove).toHaveBeenCalledWith('o1');
    expect(emitter.emit).toHaveBeenCalledWith(ACCOUNT_RESET, { userId: 'u1' });
  });

  it('is a Pro feature', async () => {
    const { service, tx } = setup(true);
    expect(await feature(service.reset('u1'))).toBe('RESET');
    expect(tx.order.deleteMany).not.toHaveBeenCalled();
  });
});

describe('lesson levels on the free plan', () => {
  const { LEVELS } = jest.requireActual('../education/content') as typeof import('../education/content');
  const { EducationService } = jest.requireActual('../education/education.service') as typeof import('../education/education.service');
  const freeIds = LEVELS.filter((l) => l.n <= 5).flatMap((l) => l.lessons.map((x) => x.id));
  const firstPro = LEVELS.find((l) => l.n === 6)!.lessons[0].id;

  function setup(done: string[], ent: EntitlementService) {
    const service = Object.create(EducationService.prototype) as InstanceType<typeof EducationService>;
    Object.assign(service, {
      entitlements: ent,
      prisma: {
        lessonProgress: {
          findMany: jest.fn().mockResolvedValue(done.map((lessonId) => ({ lessonId }))),
          findUnique: jest.fn().mockResolvedValue(null),
        },
      },
    });
    return service;
  }

  it('opens level 6 only for Pro once level 5 is done', async () => {
    expect(await feature(setup(freeIds, entitlements(true)).getLesson('u1', firstPro, 'tr'))).toBe('LESSONS');
    expect(await setup(freeIds, entitlements(true, new Date('2026-12-01T00:00:00Z'))).getLesson('u1', firstPro, 'tr')).toMatchObject({ id: firstPro });
  });

  it('keeps finished Pro lessons open after the subscription ends', async () => {
    const lesson = await setup([...freeIds, firstPro], entitlements(true)).getLesson('u1', firstPro, 'tr');
    expect(lesson).toMatchObject({ id: firstPro, completed: true });
  });
});
