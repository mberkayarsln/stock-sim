import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { Cron } from '@nestjs/schedule';
import { LeaderboardPeriod, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfig } from '../config/app-config';
import { D } from '../common/prisma/decimal';
import { Language } from '../common/i18n/language';
import { PortfolioService } from '../portfolio/portfolio.service';
import { MarketCalendar } from '../matching/calendar/market-calendar';
import { LEADERBOARD_VISIBILITY_CHANGED } from '../user/user.events';
import { ACCOUNT_RESET, AccountResetEvent, ORDER_FILLED } from '../matching/events';
import { etDay, isComputable, monthStartDay, periodInfo, PeriodInfo, weekStartDay } from './periods';
import { rankCandidates } from './ranking';
import { LEADERBOARD_PERIOD_CLOSED, LEADERBOARD_UPDATED, LeaderboardPeriodClosedEvent } from './leaderboard.events';

const CURRENCY = 'USD' as const;
const PERIODS: LeaderboardPeriod[] = ['WEEK', 'MONTH', 'YEAR'];
const TOP_LIMIT = 100;
const LISTED = { leaderboardVisible: true, isGuest: false };
export const FILL_RECOMPUTE_DELAY_MS = 1_000;

export interface LeaderboardRow {
  rank: number;
  name: string;
  avatar: string | null;
  returnPct: string;
  profit: string;
  me: boolean;
}

export interface LeaderboardView {
  period: LeaderboardPeriod;
  key: string;
  startsAt: string;
  endsAt: string;
  nextStartsAt: string;
  started: boolean;
  ended: boolean;
  updatedAt: string | null;
  total: number;
  eligible: boolean;
  visible: boolean;
  guest: boolean;
  me: { rank: number; returnPct: string; profit: string } | null;
  rows: LeaderboardRow[];
}

export interface EquityBaselines {
  start: string;
  day: string;
  week: string;
  month: string;
}

export interface LeaderboardSummary {
  eligible: boolean;
  visible: boolean;
  guest: boolean;
  total: number;
  me: { rank: number; returnPct: string; profit: string } | null;
}

type NamedUser = { id: string; nickname: string | null; firstName: string | null; lastName: string | null };

function displayName(user: NamedUser, lang: Language): string {
  if (user.nickname) return user.nickname;
  if (user.firstName) return user.lastName ? `${user.firstName} ${user.lastName.charAt(0)}.` : user.firstName;
  return lang === 'tr' ? 'Yatırımcı' : 'Investor';
}

@Injectable()
export class LeaderboardService implements OnApplicationBootstrap {
  private readonly logger = new Logger(LeaderboardService.name);
  private running: Promise<void> | null = null;
  private rerun = false;
  private pendingFill: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly portfolio: PortfolioService,
    private readonly calendar: MarketCalendar,
    private readonly config: AppConfig,
    private readonly emitter: EventEmitter2,
  ) {}

  onApplicationBootstrap(): void {
    void this.recompute().catch((error) => this.logger.warn(`Initial leaderboard compute failed: ${String(error)}`));
  }

  @Cron('* 9-15 * * 1-5', { timeZone: 'America/New_York' })
  async duringSession(): Promise<void> {
    if (this.calendar.isOpen(new Date())) {
      await this.recompute();
    }
  }

  @Cron('5 16 * * 1-5', { timeZone: 'America/New_York' })
  async afterClose(): Promise<void> {
    const now = new Date();
    await this.snapshot(now);
    await this.recompute(now);
    await this.announceClosedWeek(now);
  }

  async announceClosedWeek(now: Date): Promise<void> {
    const info = periodInfo('WEEK', now);
    if (now < info.endsAt) return;
    const entries = await this.prisma.leaderboardEntry.findMany({
      where: { period: 'WEEK', periodKey: info.key, user: LISTED },
      select: { userId: true, rank: true, returnPct: true },
    });
    if (entries.length === 0) return;
    const event: LeaderboardPeriodClosedEvent = {
      period: 'WEEK',
      key: info.key,
      results: entries.map((e) => ({ userId: e.userId, rank: e.rank, returnPct: e.returnPct.toString() })),
    };
    this.emitter.emit(LEADERBOARD_PERIOD_CLOSED, event);
  }

  @OnEvent(ORDER_FILLED)
  onOrderFilled(): void {
    if (this.pendingFill) return;
    this.pendingFill = setTimeout(() => {
      this.pendingFill = null;
      void this.recompute().catch((error) => this.logger.warn(`Leaderboard compute after fill failed: ${String(error)}`));
    }, FILL_RECOMPUTE_DELAY_MS);
  }

  @OnEvent(ACCOUNT_RESET)
  async onAccountReset(event: AccountResetEvent): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.equitySnapshot.deleteMany({ where: { userId: event.userId } }),
      this.prisma.leaderboardEntry.deleteMany({ where: { userId: event.userId } }),
    ]);
    await this.recompute();
  }

  @OnEvent(LEADERBOARD_VISIBILITY_CHANGED)
  async onVisibilityChanged(): Promise<void> {
    await this.recompute();
  }

  async snapshot(now = new Date()): Promise<void> {
    const equity = await this.portfolio.equityByUser(CURRENCY);
    const day = new Date(`${etDay(now)}T00:00:00Z`);
    await this.prisma.$transaction([
      this.prisma.equitySnapshot.deleteMany({ where: { day, currency: CURRENCY } }),
      this.prisma.equitySnapshot.createMany({
        data: [...equity].map(([userId, value]) => ({ userId, day, currency: CURRENCY, equity: value })),
      }),
    ]);
    this.logger.log(`Equity snapshot stored for ${equity.size} users`);
  }

  async recompute(now?: Date): Promise<void> {
    if (this.running) {
      this.rerun = true;
      return this.running;
    }
    this.running = this.computeUntilSettled(now).finally(() => {
      this.running = null;
    });
    return this.running;
  }

  private async computeUntilSettled(now?: Date): Promise<void> {
    let at = now ?? new Date();
    for (;;) {
      this.rerun = false;
      await this.computeAll(at);
      this.emitter.emit(LEADERBOARD_UPDATED);
      if (!this.rerun) return;
      at = new Date();
    }
  }

  private async computeAll(now: Date): Promise<void> {
    const users = await this.prisma.user.findMany({
      where: { isGuest: false, orders: { some: { status: 'FILLED' } } },
      select: { id: true, leaderboardVisible: true },
    });
    const equity = await this.portfolio.equityByUser(CURRENCY);
    const startingCash = D(this.config.STARTING_CASH);

    for (const period of PERIODS) {
      const info = periodInfo(period, now);
      if (!isComputable(info, now)) continue;
      const baselines = await this.baselines(info, users.map((u) => u.id));
      const ranked = rankCandidates(
        users.map((u) => ({
          userId: u.id,
          visible: u.leaderboardVisible,
          start: baselines.get(u.id) ?? startingCash,
          equity: equity.get(u.id) ?? startingCash,
        })),
      );
      await this.prisma.$transaction([
        this.prisma.leaderboardEntry.deleteMany({ where: { period, periodKey: info.key } }),
        this.prisma.leaderboardEntry.createMany({
          data: ranked.map((r) => ({
            period,
            periodKey: info.key,
            userId: r.userId,
            startEquity: r.start,
            equity: r.equity,
            profit: r.profit,
            returnPct: r.returnPct.toDecimalPlaces(6),
            rank: r.rank,
          })),
        }),
      ]);
    }
  }

  private async baselines(info: PeriodInfo, userIds: string[]): Promise<Map<string, Prisma.Decimal>> {
    if (userIds.length === 0) return new Map();
    const rows = await this.prisma.equitySnapshot.findMany({
      where: { userId: { in: userIds }, currency: CURRENCY, day: { lt: new Date(`${info.startDay}T00:00:00Z`) } },
      orderBy: { day: 'desc' },
      distinct: ['userId'],
      select: { userId: true, equity: true },
    });
    return new Map(rows.map((r) => [r.userId, r.equity]));
  }

  async view(userId: string, period: LeaderboardPeriod, lang: Language, now = new Date()): Promise<LeaderboardView> {
    const info = periodInfo(period, now);
    const where = { period, periodKey: info.key };
    const [user, eligible, rows, mine, total, latest] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId }, select: { leaderboardVisible: true, isGuest: true } }),
      this.isEligible(userId),
      this.prisma.leaderboardEntry.findMany({
        where: { ...where, user: LISTED },
        orderBy: { rank: 'asc' },
        take: TOP_LIMIT,
        include: { user: { select: { id: true, nickname: true, firstName: true, lastName: true, avatar: true } } },
      }),
      this.prisma.leaderboardEntry.findUnique({ where: { period_periodKey_userId: { ...where, userId } } }),
      this.prisma.leaderboardEntry.count({ where: { ...where, user: LISTED } }),
      this.prisma.leaderboardEntry.findFirst({ where, orderBy: { updatedAt: 'desc' }, select: { updatedAt: true } }),
    ]);

    return {
      period,
      key: info.key,
      startsAt: info.startsAt.toISOString(),
      endsAt: info.endsAt.toISOString(),
      nextStartsAt: info.nextStartsAt.toISOString(),
      started: now >= info.startsAt,
      ended: now >= info.endsAt,
      updatedAt: latest?.updatedAt.toISOString() ?? null,
      total,
      eligible: eligible && !user?.isGuest,
      visible: user?.leaderboardVisible ?? true,
      guest: user?.isGuest ?? false,
      me: mine && user?.leaderboardVisible !== false && !user?.isGuest ? { rank: mine.rank, returnPct: mine.returnPct.toString(), profit: mine.profit.toString() } : null,
      rows: rows.map((r) => ({
        rank: r.rank,
        name: displayName(r.user, lang),
        avatar: r.user.avatar,
        returnPct: r.returnPct.toString(),
        profit: r.profit.toString(),
        me: r.userId === userId,
      })),
    };
  }

  async summary(userId: string, now = new Date()): Promise<LeaderboardSummary> {
    const info = periodInfo('WEEK', now);
    const where = { period: 'WEEK' as const, periodKey: info.key };
    const [user, eligible, mine, total] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId }, select: { leaderboardVisible: true, isGuest: true } }),
      this.isEligible(userId),
      this.prisma.leaderboardEntry.findUnique({ where: { period_periodKey_userId: { ...where, userId } } }),
      this.prisma.leaderboardEntry.count({ where: { ...where, user: LISTED } }),
    ]);
    return {
      eligible: eligible && !user?.isGuest,
      visible: user?.leaderboardVisible ?? true,
      guest: user?.isGuest ?? false,
      total,
      me: mine && user?.leaderboardVisible !== false && !user?.isGuest ? { rank: mine.rank, returnPct: mine.returnPct.toString(), profit: mine.profit.toString() } : null,
    };
  }

  async equityBaselines(userId: string, now = new Date()): Promise<EquityBaselines> {
    const start = D(this.config.STARTING_CASH);
    const before = async (day: string) => {
      const row = await this.prisma.equitySnapshot.findFirst({
        where: { userId, currency: CURRENCY, day: { lt: new Date(`${day}T00:00:00Z`) } },
        orderBy: { day: 'desc' },
        select: { equity: true },
      });
      return (row?.equity ?? start).toString();
    };
    const [day, week, month] = await Promise.all([before(etDay(now)), before(weekStartDay(now)), before(monthStartDay(now))]);
    return { start: start.toString(), day, week, month };
  }

  private async isEligible(userId: string): Promise<boolean> {
    return (await this.prisma.order.findFirst({ where: { userId, status: 'FILLED' }, select: { id: true } })) !== null;
  }
}
