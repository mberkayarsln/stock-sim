import { Injectable } from '@nestjs/common';
import { AppConfig } from '../config/app-config';
import { PrismaService } from '../prisma/prisma.service';

export type ProPlan = 'monthly' | 'yearly' | 'manual';

export interface ProStatus {
  active: boolean;
  plan: ProPlan | null;
  trial: boolean;
  willRenew: boolean;
  expiresAt: string | null;
}

export function planOf(productId: string | null): ProPlan | null {
  if (productId === 'manual') return 'manual';
  if (productId?.endsWith('.yearly')) return 'yearly';
  if (productId?.endsWith('.monthly')) return 'monthly';
  return null;
}

@Injectable()
export class EntitlementService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
  ) {}

  get limitsEnabled(): boolean {
    return this.config.PRO_LIMITS_ENABLED;
  }

  async status(userId: string, now = new Date()): Promise<ProStatus> {
    const sub = await this.prisma.subscription.findUnique({ where: { userId } });
    if (!sub) return { active: false, plan: null, trial: false, willRenew: false, expiresAt: null };
    return { active: sub.expiresAt > now, plan: planOf(sub.productId), trial: sub.isTrial, willRenew: sub.willRenew, expiresAt: sub.expiresAt.toISOString() };
  }

  async isPro(userId: string, now = new Date()): Promise<boolean> {
    return (await this.status(userId, now)).active;
  }

  async limited(userId: string, now = new Date()): Promise<boolean> {
    if (!this.limitsEnabled && !(await this.isTestUser(userId))) return false;
    return !(await this.isPro(userId, now));
  }

  private async isTestUser(userId: string): Promise<boolean> {
    const testers = this.config.PRO_LIMITS_TEST_USERS ?? [];
    if (testers.length === 0) return false;
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
    return !!user?.email && testers.includes(user.email.toLowerCase());
  }
}
