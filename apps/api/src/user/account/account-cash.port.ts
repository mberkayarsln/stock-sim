import { Decimal } from 'decimal.js';
import { Currency } from '../../common/money/currency.enum';
import { PrismaTransaction } from '../../common/prisma/transaction';

export interface AccountCashPort {
  availableCash(
    tx: PrismaTransaction,
    userId: string,
    currency: Currency,
  ): Promise<Decimal>;

  block(
    tx: PrismaTransaction,
    userId: string,
    currency: Currency,
    amount: Decimal,
  ): Promise<void>;

  release(
    tx: PrismaTransaction,
    userId: string,
    currency: Currency,
    amount: Decimal,
  ): Promise<void>;

  debit(
    tx: PrismaTransaction,
    userId: string,
    currency: Currency,
    amount: Decimal,
  ): Promise<void>;

  credit(
    tx: PrismaTransaction,
    userId: string,
    currency: Currency,
    amount: Decimal,
  ): Promise<void>;
}

export const ACCOUNT_CASH_PORT = Symbol('ACCOUNT_CASH_PORT');
