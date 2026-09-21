import { Decimal } from 'decimal.js';
import { OrderSide, OrderType } from '@prisma/client';
import {
  MatchingEngine,
  OrderDecisionInput,
  Snapshot,
} from './matching-engine';

const engine = new MatchingEngine();

const T0 = new Date('2026-09-16T14:00:00Z');
const AFTER = new Date('2026-09-16T14:05:00Z');
const BEFORE = new Date('2026-09-16T13:55:00Z');

function order(overrides: Partial<OrderDecisionInput>): OrderDecisionInput {
  return {
    side: OrderSide.BUY,
    type: OrderType.MARKET,
    limitPrice: null,
    createdAt: T0,
    ...overrides,
  };
}

function snap(price: string, at: Date = AFTER): Snapshot {
  return { price: new Decimal(price), at };
}

describe('MatchingEngine.decide', () => {
  describe('look-ahead bias guard', () => {
    it('does not fill on a snapshot at or before createdAt', () => {
      expect(engine.decide(order({}), snap('100', T0), true).shouldFill).toBe(
        false,
      );
      expect(
        engine.decide(order({}), snap('100', BEFORE), true).shouldFill,
      ).toBe(false);
    });

    it('fills on a snapshot strictly after createdAt', () => {
      expect(engine.decide(order({}), snap('100', AFTER), true).shouldFill).toBe(
        true,
      );
    });
  });

  describe('session gating', () => {
    it('does not fill when session is closed', () => {
      expect(engine.decide(order({}), snap('100'), false).shouldFill).toBe(
        false,
      );
    });
  });

  describe('market orders', () => {
    it('market buy fills at snapshot price', () => {
      const d = engine.decide(
        order({ side: OrderSide.BUY, type: OrderType.MARKET }),
        snap('123.45'),
        true,
      );
      expect(d.shouldFill).toBe(true);
      expect(d.fillPrice!.equals(new Decimal('123.45'))).toBe(true);
    });

    it('market sell fills at snapshot price', () => {
      const d = engine.decide(
        order({ side: OrderSide.SELL, type: OrderType.MARKET }),
        snap('99.9'),
        true,
      );
      expect(d.fillPrice!.equals(new Decimal('99.9'))).toBe(true);
    });
  });

  describe('limit buy', () => {
    const buy = (limit: string) =>
      order({
        side: OrderSide.BUY,
        type: OrderType.LIMIT,
        limitPrice: new Decimal(limit),
      });

    it('fills when price <= limit, at price (improvement)', () => {
      const d = engine.decide(buy('100'), snap('95'), true);
      expect(d.shouldFill).toBe(true);
      expect(d.fillPrice!.equals(new Decimal('95'))).toBe(true);
    });

    it('fills at limit when price equals limit', () => {
      const d = engine.decide(buy('100'), snap('100'), true);
      expect(d.fillPrice!.equals(new Decimal('100'))).toBe(true);
    });

    it('does not fill when price > limit', () => {
      expect(engine.decide(buy('100'), snap('105'), true).shouldFill).toBe(
        false,
      );
    });
  });

  describe('limit sell', () => {
    const sell = (limit: string) =>
      order({
        side: OrderSide.SELL,
        type: OrderType.LIMIT,
        limitPrice: new Decimal(limit),
      });

    it('fills when price >= limit, at price (improvement)', () => {
      const d = engine.decide(sell('100'), snap('110'), true);
      expect(d.shouldFill).toBe(true);
      expect(d.fillPrice!.equals(new Decimal('110'))).toBe(true);
    });

    it('does not fill when price < limit', () => {
      expect(engine.decide(sell('100'), snap('95'), true).shouldFill).toBe(
        false,
      );
    });
  });
});
