import { Injectable, NotFoundException } from '@nestjs/common';
import { Currency, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfig } from '../config/app-config';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ProfileView } from './profile.view';

@Injectable()
export class UserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
  ) {}

  async ensureUser(
    supabaseId: string,
    email: string,
    meta?: { firstName?: string; lastName?: string },
  ): Promise<{ id: string }> {
    const existing = await this.prisma.user.findUnique({ where: { supabaseId } });
    const backfill =
      existing && !existing.firstName && meta?.firstName
        ? { firstName: meta.firstName, lastName: meta.lastName }
        : {};
    const user = await this.prisma.user.upsert({
      where: { supabaseId },
      update: { email, ...backfill },
      create: { supabaseId, email, firstName: meta?.firstName, lastName: meta?.lastName },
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

    return { id: user.id };
  }

  async getProfile(userId: string): Promise<ProfileView> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return {
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      birthDate: user.birthDate,
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<ProfileView> {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone,
        birthDate: dto.birthDate,
      },
    });
    return {
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      birthDate: user.birthDate,
    };
  }
}
