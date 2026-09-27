import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { InstrumentView } from '../instrument/instrument.view';
import { toView } from '../instrument/instrument.mapper';

@Injectable()
export class WatchlistService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<InstrumentView[]> {
    const items = await this.prisma.watchlistItem.findMany({
      where: { userId },
      include: { instrument: true },
      orderBy: { createdAt: 'desc' },
    });
    return items.map((item) => toView(item.instrument));
  }

  async add(userId: string, instrumentId: string): Promise<InstrumentView> {
    const instrument = await this.prisma.instrument.findUnique({ where: { id: instrumentId } });
    if (!instrument) {
      throw new NotFoundException(`Instrument ${instrumentId} not found`);
    }
    await this.prisma.watchlistItem.upsert({
      where: { userId_instrumentId: { userId, instrumentId } },
      update: {},
      create: { userId, instrumentId },
    });
    return toView(instrument);
  }

  async remove(userId: string, instrumentId: string): Promise<void> {
    await this.prisma.watchlistItem.deleteMany({ where: { userId, instrumentId } });
  }
}
