import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { AppConfig } from '../config/app-config';
import { PrismaService } from '../prisma/prisma.service';
import { BillingController, userIdsOf } from './billing.controller';
import { EntitlementService } from './entitlement.service';
import { RawSubscriber, RevenueCatClient } from './revenuecat.client';
import { SubscriptionSyncService, toSubscriptionState } from './subscription-sync.service';

const USER = '97928b6d-32ab-4264-b6de-dbd228099e34';
const OTHER = '11111111-2222-4333-8444-555555555555';

const subscriber = (overrides: Partial<{ period: string; unsubscribed: string | null; refunded: string | null; expires: string | null }> = {}): RawSubscriber => ({
  entitlements: { pro: { expires_date: overrides.expires === undefined ? '2026-10-24T10:00:00Z' : overrides.expires, product_identifier: 'com.stocksim.app.pro.yearly', purchase_date: '2026-10-17T10:00:00Z' } },
  subscriptions: {
    'com.stocksim.app.pro.yearly': {
      expires_date: '2026-10-24T10:00:00Z',
      period_type: overrides.period ?? 'trial',
      unsubscribe_detected_at: overrides.unsubscribed ?? null,
      billing_issues_detected_at: null,
      refunded_at: overrides.refunded ?? null,
      is_sandbox: true,
      store: 'app_store',
    },
  },
});

describe('toSubscriptionState', () => {
  it('reads a trial that will renew', () => {
    expect(toSubscriptionState(subscriber(), 'pro')).toEqual({
      productId: 'com.stocksim.app.pro.yearly',
      expiresAt: new Date('2026-10-24T10:00:00Z'),
      isTrial: true,
      willRenew: true,
    });
  });

  it('marks cancelled or refunded subscriptions as not renewing', () => {
    expect(toSubscriptionState(subscriber({ period: 'normal', unsubscribed: '2026-10-18T00:00:00Z' }), 'pro')).toMatchObject({ isTrial: false, willRenew: false });
    expect(toSubscriptionState(subscriber({ period: 'normal', refunded: '2026-10-18T00:00:00Z' }), 'pro')).toMatchObject({ willRenew: false });
  });

  it('returns nothing without the entitlement and treats a missing expiry as lifetime', () => {
    expect(toSubscriptionState({ entitlements: {}, subscriptions: {} }, 'pro')).toBeNull();
    expect(toSubscriptionState(subscriber({ expires: null }), 'pro')?.expiresAt.getUTCFullYear()).toBe(2100);
  });
});

describe('SubscriptionSyncService', () => {
  function setup(raw: RawSubscriber, exists = true) {
    const prisma = {
      user: { findFirst: jest.fn().mockResolvedValue(exists ? { id: USER, supabaseId: OTHER } : null) },
      subscription: { upsert: jest.fn(), deleteMany: jest.fn() },
    };
    const client = { subscriber: jest.fn().mockResolvedValue(raw) } as unknown as RevenueCatClient;
    const service = new SubscriptionSyncService(prisma as unknown as PrismaService, client, { REVENUECAT_ENTITLEMENT: 'pro' } as AppConfig);
    return { service, prisma, client };
  }

  it('stores the current RevenueCat state under our user, asking RevenueCat by the Supabase id', async () => {
    const { service, prisma, client } = setup(subscriber());
    await service.sync(OTHER);
    expect(client.subscriber).toHaveBeenCalledWith(OTHER);
    expect(prisma.subscription.upsert).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: USER }, create: expect.objectContaining({ userId: USER, isTrial: true }) }));
  });

  it('clears store subscriptions but keeps manual grants when the entitlement is gone', async () => {
    const { service, prisma } = setup({ entitlements: {}, subscriptions: {} });
    await service.sync(USER);
    expect(prisma.subscription.deleteMany).toHaveBeenCalledWith({ where: { userId: USER, productId: { not: 'manual' } } });
  });

  it('ignores ids that are not our users', async () => {
    const { service, client } = setup(subscriber(), false);
    expect(await service.sync(USER)).toBeNull();
    expect(client.subscriber).not.toHaveBeenCalled();
  });
});

describe('RevenueCat webhook', () => {
  function setup(auth?: string) {
    const sync = { sync: jest.fn() } as unknown as SubscriptionSyncService;
    const controller = new BillingController({ REVENUECAT_WEBHOOK_AUTH: auth } as AppConfig, sync, {} as EntitlementService);
    return { controller, sync };
  }

  it('collects every user id an event touches and skips anonymous ones', () => {
    expect(userIdsOf({ app_user_id: USER, original_app_user_id: '$RCAnonymousID:abc', aliases: [USER, '$RCAnonymousID:abc'], transferred_from: [OTHER] })).toEqual([USER, OTHER]);
  });

  it('syncs the users of an authorized event', async () => {
    const { controller, sync } = setup('Bearer secret');
    await controller.webhook('Bearer secret', { event: { type: 'INITIAL_PURCHASE', app_user_id: USER } });
    expect(sync.sync).toHaveBeenCalledWith(USER);
  });

  it('rejects a wrong secret and refuses while unconfigured', async () => {
    await expect(setup('Bearer secret').controller.webhook('Bearer nope', { event: {} })).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(setup(undefined).controller.webhook('Bearer secret', { event: {} })).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
