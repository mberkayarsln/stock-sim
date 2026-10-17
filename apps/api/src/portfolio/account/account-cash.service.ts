import { Injectable } from '@nestjs/common';
import { Currency, Prisma, Wallet } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { PrismaTx } from '../../common/prisma/transaction';
import { D } from '../../common/prisma/decimal';

@Injectable()
export class AccountCashService {
  constructor(private readonly prisma: PrismaService) {}

  getWallet(userId: string, currency: Currency): Promise<Wallet | null> {
    return this.prisma.wallet.findUnique({
      where: { userId_currency: { userId, currency } },
    });
  }

  listWallets(userId: string): Promise<Wallet[]> {
    return this.prisma.wallet.findMany({ where: { userId } });
  }

  async available(userId: string, currency: Currency): Promise<Prisma.Decimal> {
    const wallet = await this.getWallet(userId, currency);
    if (!wallet) {
      return D(0);
    }
    return wallet.balance.minus(wallet.reserved);
  }

  async availableWithin(tx: PrismaTx, userId: string, currency: Currency): Promise<Prisma.Decimal> {
    const wallet = await tx.wallet.findUnique({ where: { userId_currency: { userId, currency } } });
    if (!wallet) {
      return D(0);
    }
    return wallet.balance.minus(wallet.reserved);
  }

  async debit(tx: PrismaTx, userId: string, currency: Currency, amount: Prisma.Decimal): Promise<void> {
    await tx.wallet.update({
      where: { userId_currency: { userId, currency } },
      data: { balance: { decrement: amount } },
    });
  }

  async credit(tx: PrismaTx, userId: string, currency: Currency, amount: Prisma.Decimal): Promise<void> {
    await tx.wallet.update({
      where: { userId_currency: { userId, currency } },
      data: { balance: { increment: amount } },
    });
  }

  async reserve(tx: PrismaTx, userId: string, currency: Currency, amount: Prisma.Decimal): Promise<void> {
    await tx.wallet.update({
      where: { userId_currency: { userId, currency } },
      data: { reserved: { increment: amount } },
    });
  }

  async release(tx: PrismaTx, userId: string, currency: Currency, amount: Prisma.Decimal): Promise<void> {
    await tx.wallet.update({
      where: { userId_currency: { userId, currency } },
      data: { reserved: { decrement: amount } },
    });
  }

  async resetWithin(tx: PrismaTx, userId: string, currency: Currency, balance: Prisma.Decimal): Promise<void> {
    await tx.wallet.upsert({
      where: { userId_currency: { userId, currency } },
      update: { balance, reserved: new Prisma.Decimal(0) },
      create: { userId, currency, balance },
    });
  }
}
