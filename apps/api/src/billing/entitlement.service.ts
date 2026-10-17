import { Injectable } from '@nestjs/common';
import { AppConfig } from '../config/app-config';
import { PrismaService } from '../prisma/prisma.service';

export interface ProStatus {
  active: boolean;
  trial: boolean;
  willRenew: boolean;
  expiresAt: string | null;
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
    if (!sub) return { active: false, trial: false, willRenew: false, expiresAt: null };
    return { active: sub.expiresAt > now, trial: sub.isTrial, willRenew: sub.willRenew, expiresAt: sub.expiresAt.toISOString() };
  }

  async isPro(userId: string, now = new Date()): Promise<boolean> {
    return (await this.status(userId, now)).active;
  }

  async limited(userId: string, now = new Date()): Promise<boolean> {
    if (!this.limitsEnabled) return false;
    return !(await this.isPro(userId, now));
  }
}
