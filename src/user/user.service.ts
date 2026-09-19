import { Injectable } from '@nestjs/common';
import { Decimal } from 'decimal.js';
import { PrismaService } from '../prisma/prisma.service';
import { Money } from '../common/money/money';
import { Currency } from '../common/money/currency.enum';

export interface UserProfile {
  userId: string;
  supabaseId: string;
  email: string;
  wallets: Money[];
}

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string): Promise<UserProfile | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { wallets: true },
    });
    if (!user) {
      return null;
    }
    return {
      userId: user.id,
      supabaseId: user.supabaseId,
      email: user.email,
      wallets: user.wallets.map((w) =>
        Money.of(new Decimal(w.balance.toString()), w.currency as Currency),
      ),
    };
  }
}
