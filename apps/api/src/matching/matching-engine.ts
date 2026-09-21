import { Injectable } from '@nestjs/common';
import { Decimal } from 'decimal.js';
import { OrderSide, OrderType } from '@prisma/client';

export interface OrderDecisionInput {
  side: OrderSide;
  type: OrderType;
  limitPrice: Decimal | null;
  createdAt: Date;
}

export interface Snapshot {
  price: Decimal;
  at: Date;
}

export interface FillDecision {
  shouldFill: boolean;
  fillPrice: Decimal | null;
}

const NO_FILL: FillDecision = { shouldFill: false, fillPrice: null };

@Injectable()
export class MatchingEngine {
  decide(
    order: OrderDecisionInput,
    snapshot: Snapshot,
    sessionOpen: boolean,
  ): FillDecision {
    if (snapshot.at.getTime() <= order.createdAt.getTime()) {
      return NO_FILL;
    }
    if (!sessionOpen) {
      return NO_FILL;
    }

    if (order.type === OrderType.MARKET) {
      return { shouldFill: true, fillPrice: snapshot.price };
    }

    const limit = order.limitPrice;
    if (!limit) {
      return NO_FILL;
    }

    if (order.side === OrderSide.BUY) {
      if (snapshot.price.lessThanOrEqualTo(limit)) {
        return {
          shouldFill: true,
          fillPrice: Decimal.min(snapshot.price, limit),
        };
      }
      return NO_FILL;
    }

    if (snapshot.price.greaterThanOrEqualTo(limit)) {
      return {
        shouldFill: true,
        fillPrice: Decimal.max(snapshot.price, limit),
      };
    }
    return NO_FILL;
  }
}
