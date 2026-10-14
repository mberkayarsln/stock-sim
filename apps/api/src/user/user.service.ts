import { BadGatewayException, ConflictException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Currency, Prisma, User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfig } from '../config/app-config';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ProfileView } from './profile.view';
import { LEADERBOARD_VISIBILITY_CHANGED, USER_DELETED, UserDeletedEvent } from './user.events';
import { AppleTokenRevoker } from './apple-token-revoker';

type FirstRunStep = 'onboarding' | 'tour';

function toProfileView(user: User, hasPassword: boolean): ProfileView {
  return {
    email: user.email,
    guest: user.isGuest,
    hasPassword,
    firstName: user.firstName,
    lastName: user.lastName,
    onboardingDone: user.onboardingDoneAt !== null,
    tourDone: user.tourDoneAt !== null,
    notifyOrders: user.notifyOrders,
    notifyPriceAlerts: user.notifyPriceAlerts,
    showTips: user.showTips,
    nickname: user.nickname,
    avatar: user.avatar,
    leaderboardVisible: user.leaderboardVisible,
  };
}

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);
  private readonly ensured = new Map<string, { id: string; named: boolean; email: string | null; guest: boolean }>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
    private readonly emitter: EventEmitter2,
    private readonly apple: AppleTokenRevoker,
  ) {}

  async ensureUser(
    supabaseId: string,
    email: string | null,
    meta?: { firstName?: string; lastName?: string },
    guest = false,
  ): Promise<{ id: string }> {
    const cached = this.ensured.get(supabaseId);
    if (cached && (cached.named || !meta?.firstName) && cached.email === email && cached.guest === guest) {
      return { id: cached.id };
    }
    const existing = await this.prisma.user.findUnique({ where: { supabaseId } });
    const backfill =
      existing && !existing.firstName && meta?.firstName
        ? { firstName: meta.firstName, lastName: meta.lastName }
        : {};
    const user = await this.prisma.user.upsert({
      where: { supabaseId },
      update: { email, isGuest: guest, ...backfill },
      create: { supabaseId, email, isGuest: guest, firstName: meta?.firstName, lastName: meta?.lastName },
    });

    await this.prisma.wallet.upsert({
      where: { userId_currency: { userId: user.id, currency: Currency.USD } },
      update: {},
      create: {
        userId: user.id,
        currency: Currency.USD,
        balance: new Prisma.Decimal(this.config.STARTING_CASH),
      },
    });

    this.ensured.set(supabaseId, { id: user.id, named: !!user.firstName, email, guest });
    return { id: user.id };
  }

  async getProfile(userId: string): Promise<ProfileView> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return toProfileView(user, await this.hasPassword(user.supabaseId));
  }

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<ProfileView> {
    if (dto.nickname) {
      const taken = await this.prisma.user.findFirst({
        where: { nickname: { equals: dto.nickname, mode: 'insensitive' }, id: { not: userId } },
        select: { id: true },
      });
      if (taken) {
        throw new ConflictException('NICKNAME_TAKEN');
      }
    }
    const before = await this.prisma.user.findUnique({ where: { id: userId }, select: { leaderboardVisible: true } });
    let user: User;
    try {
      user = await this.prisma.user.update({
        where: { id: userId },
        data: {
          firstName: dto.firstName,
          lastName: dto.lastName,
          notifyOrders: dto.notifyOrders,
          notifyPriceAlerts: dto.notifyPriceAlerts,
          showTips: dto.showTips,
          nickname: dto.nickname,
          leaderboardVisible: dto.leaderboardVisible,
          avatar: dto.avatar,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('NICKNAME_TAKEN');
      }
      throw error;
    }
    if (before && before.leaderboardVisible !== user.leaderboardVisible) {
      this.emitter.emit(LEADERBOARD_VISIBILITY_CHANGED, { userId });
    }
    return toProfileView(user, await this.hasPassword(user.supabaseId));
  }

  async deleteAccount(userId: string, supabaseId: string, appleAuthorizationCode?: string): Promise<void> {
    const key = this.config.SUPABASE_SERVICE_ROLE_KEY;
    if (!key) {
      throw new ServiceUnavailableException('Account deletion is not configured');
    }
    if (appleAuthorizationCode) {
      if (!this.apple.configured) {
        throw new ServiceUnavailableException('Apple sign-in revocation is not configured');
      }
      try {
        await this.apple.revokeWithAuthorizationCode(appleAuthorizationCode);
      } catch (error) {
        this.logger.warn(`Apple revocation failed: ${String(error)}`);
        throw new BadGatewayException('Could not revoke Sign in with Apple');
      }
    }
    const response = await fetch(`${this.config.SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(supabaseId)}`, {
      method: 'DELETE',
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!response.ok && response.status !== 404) {
      throw new BadGatewayException('Could not delete the sign-in account');
    }
    await this.prisma.user.delete({ where: { id: userId } });
    this.ensured.delete(supabaseId);
    this.emitter.emit(USER_DELETED, { userId } satisfies UserDeletedEvent);
  }

  private async hasPassword(supabaseId: string): Promise<boolean> {
    const rows = await this.prisma.$queryRaw<{ has_password: boolean }[]>`
      SELECT (encrypted_password IS NOT NULL AND encrypted_password <> '') AS has_password
      FROM auth.users WHERE id = ${supabaseId}::uuid`;
    return rows[0]?.has_password ?? false;
  }

  async markFirstRunDone(userId: string, step: FirstRunStep): Promise<void> {
    const field = step === 'onboarding' ? 'onboardingDoneAt' : 'tourDoneAt';
    await this.prisma.user.updateMany({ where: { id: userId, [field]: null }, data: { [field]: new Date() } });
  }
}
