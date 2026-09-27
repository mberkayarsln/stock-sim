import { Injectable } from '@nestjs/common';
import { Currency, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfig } from '../config/app-config';

@Injectable()
export class UserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
  ) {}

  async ensureUser(supabaseId: string, email: string): Promise<{ id: string }> {
    const user = await this.prisma.user.upsert({
      where: { supabaseId },
      update: { email },
      create: { supabaseId, email },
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
}
