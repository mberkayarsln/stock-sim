import { SubscriptionRegistry } from './gateway/subscription.registry';
import { MarketSubscriptions } from './market-subscriptions.service';
import { AlpacaOptionsStream } from './options/alpaca-options.stream';
import { MarketDataProvider } from './provider/market-data-provider.interface';

const OCC = 'AAPL261016C00342500';

function setup() {
  const provider = { subscribe: jest.fn(), unsubscribe: jest.fn() } as unknown as MarketDataProvider;
  const options = { subscribe: jest.fn().mockReturnValue([]), unsubscribe: jest.fn() } as unknown as AlpacaOptionsStream;
  const subscriptions = new MarketSubscriptions(new SubscriptionRegistry(), provider, options);
  return { provider, options, subscriptions };
}

describe('MarketSubscriptions', () => {
  it('sends stock symbols to the stock stream and contracts to the option stream', () => {
    const { provider, options, subscriptions } = setup();
    subscriptions.hold('aapl');
    subscriptions.hold(OCC.toLowerCase());
    expect(provider.subscribe).toHaveBeenCalledWith(['AAPL']);
    expect(options.subscribe).toHaveBeenCalledWith([OCC]);
    expect(provider.subscribe).toHaveBeenCalledTimes(1);
  });

  it('unsubscribes a contract only when its last holder lets go and retries waiting ones', () => {
    const { options, subscriptions } = setup();
    subscriptions.hold(OCC);
    subscriptions.hold(OCC);
    subscriptions.hold('AAPL261016C00350000');
    subscriptions.release(OCC);
    expect(options.unsubscribe).not.toHaveBeenCalled();

    subscriptions.release(OCC);
    expect(options.unsubscribe).toHaveBeenCalledWith([OCC]);
    expect(options.subscribe).toHaveBeenLastCalledWith(['AAPL261016C00350000']);
  });
});
