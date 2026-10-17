import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { InstrumentService } from '../instrument/instrument.service';
import { D } from '../common/prisma/decimal';
import { CreateAlertDto } from './dto/create-alert.dto';
import { PriceAlertBook } from './price-alert-book';
import { PriceAlertView, toPriceAlertView } from './price-alert.view';
import { EntitlementService } from '../billing/entitlement.service';
import { ProRequiredException } from '../billing/pro-required.exception';
import { FREE_ACTIVE_ALERTS } from '../billing/pro-limits';

const MAX_ACTIVE_ALERTS = 30;

@Injectable()
export class AlertsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly instruments: InstrumentService,
    private readonly book: PriceAlertBook,
    private readonly entitlements: EntitlementService,
  ) {}

  async list(userId: string, instrumentId?: string): Promise<PriceAlertView[]> {
    const alerts = await this.prisma.priceAlert.findMany({
      where: { userId, triggeredAt: null, ...(instrumentId ? { instrumentId } : {}) },
      orderBy: { createdAt: 'desc' },
    });
    return alerts.map(toPriceAlertView);
  }

  activeCount(userId: string): Promise<number> {
    return this.prisma.priceAlert.count({ where: { userId, triggeredAt: null } });
  }

  async create(userId: string, dto: CreateAlertDto): Promise<PriceAlertView> {
    const instrument = await this.instruments.findById(dto.instrumentId);
    const target = D(dto.targetPrice);
    if (!target.greaterThan(0)) {
      throw new BadRequestException('targetPrice must be positive');
    }
    const active = await this.activeCount(userId);
    if (active >= FREE_ACTIVE_ALERTS && (await this.entitlements.limited(userId))) {
      throw new ProRequiredException('ALERTS');
    }
    if (active >= MAX_ACTIVE_ALERTS) {
      throw new BadRequestException('Too many active alerts');
    }
    const alert = await this.prisma.priceAlert.create({
      data: { userId, instrumentId: instrument.id, direction: dto.direction, targetPrice: target },
    });
    this.book.add(alert, instrument.symbol);
    return toPriceAlertView(alert);
  }

  async remove(userId: string, id: string): Promise<void> {
    const { count } = await this.prisma.priceAlert.deleteMany({ where: { id, userId, triggeredAt: null } });
    if (count === 0) {
      throw new NotFoundException('Alert not found');
    }
    this.book.remove(id);
  }
}
