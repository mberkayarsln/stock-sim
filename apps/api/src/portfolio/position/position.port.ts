import { Decimal } from 'decimal.js';
import { PrismaTransaction } from '../../common/prisma/transaction';

export interface PositionSnapshot {
  quantity: Decimal;
  avgCost: Decimal;
  reserved: Decimal;
}

export interface PositionPort {
  get(
    tx: PrismaTransaction,
    userId: string,
    instrumentId: string,
  ): Promise<PositionSnapshot>;

  availableToSell(
    tx: PrismaTransaction,
    userId: string,
    instrumentId: string,
  ): Promise<Decimal>;

  reserve(
    tx: PrismaTransaction,
    userId: string,
    instrumentId: string,
    quantity: Decimal,
  ): Promise<void>;

  release(
    tx: PrismaTransaction,
    userId: string,
    instrumentId: string,
    quantity: Decimal,
  ): Promise<void>;

  applyBuy(
    tx: PrismaTransaction,
    userId: string,
    instrumentId: string,
    quantity: Decimal,
    price: Decimal,
  ): Promise<void>;

  applySell(
    tx: PrismaTransaction,
    userId: string,
    instrumentId: string,
    quantity: Decimal,
    price: Decimal,
    commission: Decimal,
    fromReserved: boolean,
  ): Promise<Decimal>;
}

export const POSITION_PORT = Symbol('POSITION_PORT');
