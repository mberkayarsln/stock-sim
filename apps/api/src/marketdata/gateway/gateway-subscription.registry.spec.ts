import { SymbolId } from '../../instrument/domain/symbol-id';
import { MarketDataProvider } from '../provider/market-data-provider.interface';
import { GatewaySubscriptionRegistry } from './gateway-subscription.registry';

const sym = SymbolId.of('XNAS', 'AAPL');

function setup() {
  const unsub = jest.fn();
  const provider = {
    subscribe: jest.fn().mockReturnValue(unsub),
  } as unknown as MarketDataProvider;
  return { registry: new GatewaySubscriptionRegistry(provider), provider, unsub };
}

describe('GatewaySubscriptionRegistry', () => {
  it('subscribes to the provider once for multiple acquirers', () => {
    const { registry, provider } = setup();
    registry.acquire(sym, jest.fn());
    registry.acquire(sym, jest.fn());
    expect(provider.subscribe).toHaveBeenCalledTimes(1);
  });

  it('unsubscribes only when the last acquirer releases', () => {
    const { registry, unsub } = setup();
    registry.acquire(sym, jest.fn());
    registry.acquire(sym, jest.fn());

    registry.release(sym.key);
    expect(unsub).not.toHaveBeenCalled();

    registry.release(sym.key);
    expect(unsub).toHaveBeenCalledTimes(1);
  });

  it('release of unknown symbol is a no-op', () => {
    const { registry, unsub } = setup();
    registry.release('XNAS:MSFT');
    expect(unsub).not.toHaveBeenCalled();
  });
});
