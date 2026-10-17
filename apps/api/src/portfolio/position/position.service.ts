import { Injectable } from '@nestjs/common';
import { Position, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { PrismaTx } from '../../common/prisma/transaction';
import { newAverageCost } from './position-math';

@Injectable()
export class PositionService {
  constructor(private readonly prisma: PrismaService) {}

  getPosition(userId: string, instrumentId: string): Promise<Position | null> {
    return this.prisma.position.findUnique({
      where: { userId_instrumentId: { userId, instrumentId } },
    });
  }

  listPositions(userId: string): Promise<Position[]> {
    return this.prisma.position.findMany({ where: { userId } });
  }

  async availableWithin(tx: PrismaTx, userId: string, instrumentId: string): Promise<Prisma.Decimal> {
    const position = await tx.position.findUnique({
      where: { userId_instrumentId: { userId, instrumentId } },
    });
    if (!position) {
      return new Prisma.Decimal(0);
    }
    return position.quantity.minus(position.reserved);
  }

  async applyBuy(
    tx: PrismaTx,
    userId: string,
    instrumentId: string,
    quantity: Prisma.Decimal,
    price: Prisma.Decimal,
  ): Promise<void> {
    const existing = await tx.position.findUnique({
      where: { userId_instrumentId: { userId, instrumentId } },
    });
    if (!existing) {
      await tx.position.create({
        data: { userId, instrumentId, quantity, avgCost: price },
      });
      return;
    }
    const avgCost = newAverageCost(existing.quantity, existing.avgCost, quantity, price);
    await tx.position.update({
      where: { userId_instrumentId: { userId, instrumentId } },
      data: { quantity: { increment: quantity }, avgCost },
    });
  }

  async applySell(
    tx: PrismaTx,
    userId: string,
    instrumentId: string,
    quantity: Prisma.Decimal,
  ): Promise<void> {
    await tx.position.update({
      where: { userId_instrumentId: { userId, instrumentId } },
      data: { quantity: { decrement: quantity } },
    });
  }

  async reserve(
    tx: PrismaTx,
    userId: string,
    instrumentId: string,
    quantity: Prisma.Decimal,
  ): Promise<void> {
    await tx.position.update({
      where: { userId_instrumentId: { userId, instrumentId } },
      data: { reserved: { increment: quantity } },
    });
  }

  async release(
    tx: PrismaTx,
    userId: string,
    instrumentId: string,
    quantity: Prisma.Decimal,
  ): Promise<void> {
    await tx.position.update({
      where: { userId_instrumentId: { userId, instrumentId } },
      data: { reserved: { decrement: quantity } },
    });
  }

  async clearWithin(tx: PrismaTx, userId: string): Promise<void> {
    await tx.position.deleteMany({ where: { userId } });
  }
}
