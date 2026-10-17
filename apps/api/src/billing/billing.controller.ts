import { timingSafeEqual } from 'node:crypto';
import { Body, Controller, Headers, HttpCode, Logger, Post, ServiceUnavailableException, UnauthorizedException, UseGuards } from '@nestjs/common';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import { AppConfig } from '../config/app-config';
import { STRICT_LIMIT } from '../common/throttle/rate-limits';
import { SupabaseAuthGuard } from '../common/auth/supabase-auth.guard';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../common/auth/authenticated-user';
import { EntitlementService, ProStatus } from './entitlement.service';
import { isUserId, SubscriptionSyncService } from './subscription-sync.service';

interface RevenueCatEvent {
  type?: string;
  app_user_id?: string;
  original_app_user_id?: string;
  aliases?: string[];
  transferred_from?: string[];
  transferred_to?: string[];
}

function sameSecret(given: string, expected: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function userIdsOf(event: RevenueCatEvent): string[] {
  const ids = [event.app_user_id, event.original_app_user_id, ...(event.aliases ?? []), ...(event.transferred_from ?? []), ...(event.transferred_to ?? [])];
  return [...new Set(ids.filter(isUserId))];
}

@Controller('billing')
export class BillingController {
  private readonly logger = new Logger(BillingController.name);

  constructor(
    private readonly config: AppConfig,
    private readonly sync: SubscriptionSyncService,
    private readonly entitlements: EntitlementService,
  ) {}

  @Post('revenuecat')
  @HttpCode(200)
  @SkipThrottle()
  async webhook(@Headers('authorization') authorization: string | undefined, @Body() body: { event?: RevenueCatEvent }): Promise<{ ok: true }> {
    const expected = this.config.REVENUECAT_WEBHOOK_AUTH;
    if (!expected) throw new ServiceUnavailableException('Webhook is not configured');
    if (!authorization || !sameSecret(authorization, expected)) throw new UnauthorizedException();
    const event = body?.event ?? {};
    const users = userIdsOf(event);
    for (const userId of users) await this.sync.sync(userId);
    this.logger.log(`RevenueCat ${event.type ?? 'event'} synced ${users.length} user(s)`);
    return { ok: true };
  }

  @Post('sync')
  @HttpCode(200)
  @UseGuards(SupabaseAuthGuard)
  @Throttle(STRICT_LIMIT)
  async syncMe(@CurrentUser() user: AuthenticatedUser): Promise<ProStatus> {
    await this.sync.sync(user.id!);
    return this.entitlements.status(user.id!);
  }
}
