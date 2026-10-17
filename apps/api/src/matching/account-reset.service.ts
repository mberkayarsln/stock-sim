import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { AppConfig } from '../config/app-config';
import { PrismaService } from '../prisma/prisma.service';
import { D } from '../common/prisma/decimal';
import { EntitlementService } from '../billing/entitlement.service';
import { ProRequiredException } from '../billing/pro-required.exception';
import { AccountCashService } from '../portfolio/account/account-cash.service';
import { PositionService } from '../portfolio/position/position.service';
import { PendingOrderBook } from './pending-order-book';
import { ACCOUNT_RESET, AccountResetEvent } from './events';

@Injectable()
export class AccountResetService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
    private readonly entitlements: EntitlementService,
    private readonly cash: AccountCashService,
    private readonly positions: PositionService,
    private readonly book: PendingOrderBook,
    private readonly emitter: EventEmitter2,
  ) {}

  async reset(userId: string): Promise<void> {
    if (await this.entitlements.limited(userId)) throw new ProRequiredException('RESET');
    const pending = await this.prisma.order.findMany({ where: { userId, status: { in: ['NEW', 'PENDING'] } }, select: { id: true } });
    await this.prisma.$transaction(async (tx) => {
      await tx.order.deleteMany({ where: { userId } });
      await this.positions.clearWithin(tx, userId);
      await this.cash.resetWithin(tx, userId, 'USD', D(this.config.STARTING_CASH));
    });
    pending.forEach((order) => this.book.remove(order.id));
    this.emitter.emit(ACCOUNT_RESET, { userId } satisfies AccountResetEvent);
  }
}
