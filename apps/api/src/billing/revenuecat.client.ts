import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { AppConfig } from '../config/app-config';

export interface RawEntitlement {
  expires_date: string | null;
  product_identifier: string;
  purchase_date: string;
}

export interface RawSubscription {
  expires_date: string | null;
  period_type: string;
  unsubscribe_detected_at: string | null;
  billing_issues_detected_at: string | null;
  refunded_at?: string | null;
  is_sandbox: boolean;
  store: string;
}

export interface RawSubscriber {
  entitlements: Record<string, RawEntitlement>;
  subscriptions: Record<string, RawSubscription>;
}

@Injectable()
export class RevenueCatClient {
  constructor(private readonly config: AppConfig) {}

  async subscriber(appUserId: string): Promise<RawSubscriber> {
    const key = this.config.REVENUECAT_SECRET_KEY;
    if (!key) throw new ServiceUnavailableException('RevenueCat is not configured');
    const response = await fetch(`${this.config.REVENUECAT_API_URL}/subscribers/${encodeURIComponent(appUserId)}`, {
      headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
    });
    if (!response.ok) throw new Error(`RevenueCat subscriber ${response.status}`);
    const body = (await response.json()) as { subscriber?: RawSubscriber };
    return { entitlements: body.subscriber?.entitlements ?? {}, subscriptions: body.subscriber?.subscriptions ?? {} };
  }
}
