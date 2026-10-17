import { Controller, Get, UseGuards } from '@nestjs/common';
import { SupabaseAuthGuard } from '../common/auth/supabase-auth.guard';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../common/auth/authenticated-user';
import { EntitlementService, ProStatus } from '../billing/entitlement.service';
import { FREE_ACTIVE_ALERTS, FREE_INSIGHTS_PER_DAY, FREE_LESSON_LEVELS, FREE_OPTION_BUYS_PER_DAY } from '../billing/pro-limits';
import { OrderService } from '../matching/order.service';
import { InsightService } from '../insight/insight.service';
import { AlertsService } from '../alerts/alerts.service';

interface Quota {
  used: number;
  limit: number | null;
}

export interface EntitlementsView {
  pro: ProStatus;
  limited: boolean;
  options: Quota;
  insights: Quota;
  alerts: Quota;
  freeLessonLevels: number | null;
}

@Controller('entitlements')
@UseGuards(SupabaseAuthGuard)
export class EntitlementsController {
  constructor(
    private readonly entitlements: EntitlementService,
    private readonly orders: OrderService,
    private readonly insights: InsightService,
    private readonly alerts: AlertsService,
  ) {}

  @Get()
  async get(@CurrentUser() user: AuthenticatedUser): Promise<EntitlementsView> {
    const userId = user.id!;
    const now = new Date();
    const [pro, limited, options, insights, alerts] = await Promise.all([
      this.entitlements.status(userId, now),
      this.entitlements.limited(userId, now),
      this.orders.optionBuysToday(userId, now),
      this.insights.usedToday(userId, now),
      this.alerts.activeCount(userId),
    ]);
    const cap = (limit: number) => (limited ? limit : null);
    return {
      pro,
      limited,
      options: { used: options, limit: cap(FREE_OPTION_BUYS_PER_DAY) },
      insights: { used: insights, limit: cap(FREE_INSIGHTS_PER_DAY) },
      alerts: { used: alerts, limit: cap(FREE_ACTIVE_ALERTS) },
      freeLessonLevels: cap(FREE_LESSON_LEVELS),
    };
  }
}
