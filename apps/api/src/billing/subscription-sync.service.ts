import { Injectable } from '@nestjs/common';
import { AppConfig } from '../config/app-config';
import { PrismaService } from '../prisma/prisma.service';
import { RawSubscriber, RevenueCatClient } from './revenuecat.client';

const LIFETIME = new Date('2100-01-01T00:00:00Z');
const USER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface SubscriptionState {
  productId: string;
  expiresAt: Date;
  isTrial: boolean;
  willRenew: boolean;
}

export function toSubscriptionState(subscriber: RawSubscriber, entitlement: string): SubscriptionState | null {
  const granted = subscriber.entitlements[entitlement];
  if (!granted) return null;
  const sub = subscriber.subscriptions[granted.product_identifier];
  return {
    productId: granted.product_identifier,
    expiresAt: granted.expires_date ? new Date(granted.expires_date) : LIFETIME,
    isTrial: sub?.period_type === 'trial',
    willRenew: !!sub && !sub.unsubscribe_detected_at && !sub.refunded_at,
  };
}

export function isUserId(value: unknown): value is string {
  return typeof value === 'string' && USER_ID.test(value);
}

@Injectable()
export class SubscriptionSyncService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly client: RevenueCatClient,
    private readonly config: AppConfig,
  ) {}

  async sync(appUserId: string): Promise<SubscriptionState | null> {
    const user = await this.prisma.user.findFirst({ where: { OR: [{ id: appUserId }, { supabaseId: appUserId }] }, select: { id: true, supabaseId: true } });
    if (!user) return null;
    const userId = user.id;
    const state = toSubscriptionState(await this.client.subscriber(user.supabaseId), this.config.REVENUECAT_ENTITLEMENT);
    if (!state) {
      await this.prisma.subscription.deleteMany({ where: { userId, productId: { not: 'manual' } } });
      return null;
    }
    await this.prisma.subscription.upsert({
      where: { userId },
      update: state,
      create: { userId, ...state },
    });
    return state;
  }
}
