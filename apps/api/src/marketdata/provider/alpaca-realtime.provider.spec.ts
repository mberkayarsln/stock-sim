import { AppConfig } from '../../config/app-config';
import { PriceCache } from '../price-cache';
import { AlpacaRealtimeProvider } from './alpaca-realtime.provider';

type Internals = {
  ensureConnection: () => void;
  send: (payload: Record<string, unknown>) => void;
  handleMessage: (message: { T: string; msg?: string }) => void;
};

function setup(max = 3) {
  const provider = new AlpacaRealtimeProvider({ ALPACA_STREAM_MAX_SYMBOLS: max } as AppConfig, {} as PriceCache);
  const internals = provider as unknown as Internals;
  jest.spyOn(internals, 'ensureConnection').mockImplementation(() => undefined);
  const sent: Record<string, unknown>[] = [];
  jest.spyOn(internals, 'send').mockImplementation((payload) => {
    sent.push(payload);
  });
  const authenticate = () => internals.handleMessage({ T: 'success', msg: 'authenticated' });
  return { provider, sent, authenticate };
}

describe('AlpacaRealtimeProvider', () => {
  it('never streams more symbols than the plan allows and keeps the rest as overflow', () => {
    const { provider, sent, authenticate } = setup();
    authenticate();
    provider.subscribe(['aapl', 'msft']);
    provider.subscribe(['NVDA', 'AMZN', 'TSLA']);

    expect(provider.streamed()).toEqual(['AAPL', 'MSFT', 'NVDA']);
    expect(provider.overflow()).toEqual(['AMZN', 'TSLA']);
    expect(sent).toEqual([
      { action: 'subscribe', trades: ['AAPL', 'MSFT'] },
      { action: 'subscribe', trades: ['NVDA'] },
    ]);
  });

  it('promotes overflow symbols into the stream when a slot frees up', () => {
    const { provider, sent, authenticate } = setup();
    authenticate();
    provider.subscribe(['AAPL', 'MSFT', 'NVDA', 'AMZN']);
    sent.length = 0;

    provider.unsubscribe(['MSFT']);
    expect(sent).toEqual([
      { action: 'unsubscribe', trades: ['MSFT'] },
      { action: 'subscribe', trades: ['AMZN'] },
    ]);
    expect(provider.overflow()).toEqual([]);

    provider.unsubscribe(['TSLA']);
    expect(sent).toHaveLength(2);
  });

  it('resubscribes only the streamed symbols after reconnecting', () => {
    const { provider, sent, authenticate } = setup();
    provider.subscribe(['AAPL', 'MSFT', 'NVDA', 'AMZN', 'TSLA']);
    expect(sent).toEqual([]);

    authenticate();
    expect(sent).toEqual([{ action: 'subscribe', trades: ['AAPL', 'MSFT', 'NVDA'] }]);
    expect(provider.overflow()).toEqual(['AMZN', 'TSLA']);
  });
});
