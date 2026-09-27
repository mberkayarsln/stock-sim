import { SubscriptionRegistry } from './subscription.registry';

describe('SubscriptionRegistry', () => {
  let registry: SubscriptionRegistry;

  beforeEach(() => {
    registry = new SubscriptionRegistry();
  });

  it('signals first acquire and last release', () => {
    expect(registry.acquire('aapl')).toBe(true);
    expect(registry.acquire('AAPL')).toBe(false);
    expect(registry.release('AAPL')).toBe(false);
    expect(registry.release('aapl')).toBe(true);
  });

  it('ignores release of an unknown symbol', () => {
    expect(registry.release('MSFT')).toBe(false);
  });
});
