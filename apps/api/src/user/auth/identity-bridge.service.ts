import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Currency, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from './authenticated-user';

@Injectable()
export class IdentityBridgeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async resolve(supabaseId: string, email: string): Promise<AuthenticatedUser> {
    const existing = await this.prisma.user.findUnique({
      where: { supabaseId },
    });
    if (existing) {
      return {
        userId: existing.id,
        supabaseId: existing.supabaseId,
        email: existing.email,
      };
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { supabaseId, email },
      });
      await tx.wallet.create({
        data: {
          userId: user.id,
          currency: Currency.USD,
          balance: new Prisma.Decimal(
            String(this.config.getOrThrow<number>('STARTING_CASH')),
          ),
        },
      });
      return user;
    });

    return {
      userId: created.id,
      supabaseId: created.supabaseId,
      email: created.email,
    };
  }
}
