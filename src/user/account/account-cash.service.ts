import { Injectable } from '@nestjs/common';
import { Decimal } from 'decimal.js';
import { Currency as PrismaCurrency } from '@prisma/client';
import { Currency } from '../../common/money/currency.enum';
import { PrismaTransaction } from '../../common/prisma/transaction';
import { toDecimal, toPrismaDecimal } from '../../common/prisma/decimal';
import { AccountCashPort } from './account-cash.port';

@Injectable()
export class AccountCashService implements AccountCashPort {
  async availableCash(
    tx: PrismaTransaction,
    userId: string,
    currency: Currency,
  ): Promise<Decimal> {
    const wallet = await tx.wallet.findUnique({
      where: this.walletKey(userId, currency),
    });
    if (!wallet) {
      return new Decimal(0);
    }
    return toDecimal(wallet.balance).minus(toDecimal(wallet.reserved));
  }

  async block(
    tx: PrismaTransaction,
    userId: string,
    currency: Currency,
    amount: Decimal,
  ): Promise<void> {
    await tx.wallet.update({
      where: this.walletKey(userId, currency),
      data: { reserved: { increment: toPrismaDecimal(amount) } },
    });
  }

  async release(
    tx: PrismaTransaction,
    userId: string,
    currency: Currency,
    amount: Decimal,
  ): Promise<void> {
    await tx.wallet.update({
      where: this.walletKey(userId, currency),
      data: { reserved: { decrement: toPrismaDecimal(amount) } },
    });
  }

  async debit(
    tx: PrismaTransaction,
    userId: string,
    currency: Currency,
    amount: Decimal,
  ): Promise<void> {
    await tx.wallet.update({
      where: this.walletKey(userId, currency),
      data: { balance: { decrement: toPrismaDecimal(amount) } },
    });
  }

  async credit(
    tx: PrismaTransaction,
    userId: string,
    currency: Currency,
    amount: Decimal,
  ): Promise<void> {
    await tx.wallet.update({
      where: this.walletKey(userId, currency),
      data: { balance: { increment: toPrismaDecimal(amount) } },
    });
  }

  private walletKey(userId: string, currency: Currency) {
    return {
      userId_currency: {
        userId,
        currency: currency as unknown as PrismaCurrency,
      },
    };
  }
}
