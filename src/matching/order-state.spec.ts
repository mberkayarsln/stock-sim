import { OrderStatus } from '@prisma/client';
import {
  assertTransition,
  canTransition,
  InvalidOrderTransitionError,
} from './order-state';

describe('order state machine', () => {
  it('allows NEW -> PENDING and NEW -> REJECTED', () => {
    expect(canTransition(OrderStatus.NEW, OrderStatus.PENDING)).toBe(true);
    expect(canTransition(OrderStatus.NEW, OrderStatus.REJECTED)).toBe(true);
  });

  it('allows PENDING -> FILLED/REJECTED/CANCELLED', () => {
    expect(canTransition(OrderStatus.PENDING, OrderStatus.FILLED)).toBe(true);
    expect(canTransition(OrderStatus.PENDING, OrderStatus.REJECTED)).toBe(true);
    expect(canTransition(OrderStatus.PENDING, OrderStatus.CANCELLED)).toBe(
      true,
    );
  });

  it('forbids NEW -> FILLED (no partial, must pass PENDING)', () => {
    expect(canTransition(OrderStatus.NEW, OrderStatus.FILLED)).toBe(false);
  });

  it('treats terminal states as terminal', () => {
    expect(canTransition(OrderStatus.FILLED, OrderStatus.PENDING)).toBe(false);
    expect(canTransition(OrderStatus.CANCELLED, OrderStatus.FILLED)).toBe(
      false,
    );
    expect(canTransition(OrderStatus.REJECTED, OrderStatus.PENDING)).toBe(
      false,
    );
  });

  it('assertTransition throws on invalid transition', () => {
    expect(() =>
      assertTransition(OrderStatus.FILLED, OrderStatus.CANCELLED),
    ).toThrow(InvalidOrderTransitionError);
  });
});
