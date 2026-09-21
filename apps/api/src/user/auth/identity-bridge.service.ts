import { Injectable } from '@nestjs/common';
import { Currency } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from './authenticated-user';

@Injectable()
export class IdentityBridgeService {
  constructor(private readonly prisma: PrismaService) {}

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
        data: { userId: user.id, currency: Currency.USD },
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
