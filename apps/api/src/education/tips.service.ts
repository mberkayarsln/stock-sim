import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Language } from '../common/i18n/language';
import { Tip, TipCondition, TipScreen, TIPS } from './tips';

export interface TipView {
  id: string;
  title: string;
  body: string;
}

@Injectable()
export class TipsService {
  private readonly tips: Tip[] = TIPS;

  constructor(private readonly prisma: PrismaService) {}

  async next(userId: string, screen: TipScreen, lang: Language): Promise<TipView | null> {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { showTips: true } });
    if (!user?.showTips) return null;
    const candidates = this.tips.filter((t) => t.screen === screen);
    if (candidates.length === 0) return null;
    const dismissed = await this.prisma.tipProgress.findMany({
      where: { userId, tipId: { in: candidates.map((t) => t.id) } },
      select: { tipId: true },
    });
    const done = new Set(dismissed.map((d) => d.tipId));
    for (const tip of candidates) {
      if (done.has(tip.id)) continue;
      if (tip.condition && !(await this.holds(userId, tip.condition))) continue;
      return { id: tip.id, ...tip.text[lang] };
    }
    return null;
  }

  async dismiss(userId: string, tipId: string): Promise<void> {
    if (!this.tips.some((t) => t.id === tipId)) {
      throw new NotFoundException('Tip not found');
    }
    await this.prisma.tipProgress.upsert({
      where: { userId_tipId: { userId, tipId } },
      update: {},
      create: { userId, tipId },
    });
  }

  private async holds(userId: string, condition: TipCondition): Promise<boolean> {
    if (condition === 'hasPosition') {
      return (await this.prisma.position.count({ where: { userId, quantity: { gt: 0 } } })) > 0;
    }
    return (await this.prisma.order.count({ where: { userId, status: 'PENDING' } })) > 0;
  }
}
