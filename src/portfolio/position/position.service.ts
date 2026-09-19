import { Injectable } from '@nestjs/common';
import { Decimal } from 'decimal.js';
import { PrismaTransaction } from '../../common/prisma/transaction';
import { toDecimal, toPrismaDecimal } from '../../common/prisma/decimal';
import { PositionPort, PositionSnapshot } from './position.port';
import { newAvgCost, realizedPnl } from './position-math';

@Injectable()
export class PositionService implements PositionPort {
  async get(
    tx: PrismaTransaction,
    userId: string,
    instrumentId: string,
  ): Promise<PositionSnapshot> {
    const pos = await tx.position.findUnique({
      where: this.key(userId, instrumentId),
    });
    if (!pos) {
      return {
        quantity: new Decimal(0),
        avgCost: new Decimal(0),
        reserved: new Decimal(0),
      };
    }
    return {
      quantity: toDecimal(pos.quantity),
      avgCost: toDecimal(pos.avgCost),
      reserved: toDecimal(pos.reserved),
    };
  }

  async availableToSell(
    tx: PrismaTransaction,
    userId: string,
    instrumentId: string,
  ): Promise<Decimal> {
    const pos = await this.get(tx, userId, instrumentId);
    return pos.quantity.minus(pos.reserved);
  }

  async reserve(
    tx: PrismaTransaction,
    userId: string,
    instrumentId: string,
    quantity: Decimal,
  ): Promise<void> {
    await tx.position.update({
      where: this.key(userId, instrumentId),
      data: { reserved: { increment: toPrismaDecimal(quantity) } },
    });
  }

  async release(
    tx: PrismaTransaction,
    userId: string,
    instrumentId: string,
    quantity: Decimal,
  ): Promise<void> {
    await tx.position.update({
      where: this.key(userId, instrumentId),
      data: { reserved: { decrement: toPrismaDecimal(quantity) } },
    });
  }

  async applyBuy(
    tx: PrismaTransaction,
    userId: string,
    instrumentId: string,
    quantity: Decimal,
    price: Decimal,
  ): Promise<void> {
    const pos = await tx.position.findUnique({
      where: this.key(userId, instrumentId),
    });
    if (!pos) {
      await tx.position.create({
        data: {
          userId,
          instrumentId,
          quantity: toPrismaDecimal(quantity),
          avgCost: toPrismaDecimal(price),
        },
      });
      return;
    }
    const avg = newAvgCost(
      toDecimal(pos.quantity),
      toDecimal(pos.avgCost),
      quantity,
      price,
    );
    await tx.position.update({
      where: this.key(userId, instrumentId),
      data: {
        quantity: { increment: toPrismaDecimal(quantity) },
        avgCost: toPrismaDecimal(avg),
      },
    });
  }

  async applySell(
    tx: PrismaTransaction,
    userId: string,
    instrumentId: string,
    quantity: Decimal,
    price: Decimal,
    commission: Decimal,
    fromReserved: boolean,
  ): Promise<Decimal> {
    const pos = await tx.position.findUnique({
      where: this.key(userId, instrumentId),
    });
    if (!pos) {
      throw new Error(
        `Cannot sell: no position for ${userId}/${instrumentId}`,
      );
    }
    const realized = realizedPnl(
      price,
      toDecimal(pos.avgCost),
      quantity,
      commission,
    );
    await tx.position.update({
      where: this.key(userId, instrumentId),
      data: {
        quantity: { decrement: toPrismaDecimal(quantity) },
        ...(fromReserved
          ? { reserved: { decrement: toPrismaDecimal(quantity) } }
          : {}),
      },
    });
    return realized;
  }

  private key(userId: string, instrumentId: string) {
    return { userId_instrumentId: { userId, instrumentId } };
  }
}
