import { Decimal } from 'decimal.js';
import { SymbolId } from '../../instrument/domain/symbol-id';
import { Quote } from './market-data-provider.interface';
import { QuotePoller } from './quote-poller';

const sym = SymbolId.of('XNAS', 'AAPL');

function quote(): Quote {
  return { symbolId: sym, price: new Decimal('10'), at: new Date() };
}

const flush = () => new Promise((r) => setImmediate(r));

describe('QuotePoller', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('emits immediately on subscribe', async () => {
    const fetcher = jest.fn().mockResolvedValue(quote());
    const poller = new QuotePoller(fetcher, 100000);
    const listener = jest.fn();

    poller.subscribe(sym, listener);
    await flush();

    expect(listener).toHaveBeenCalledTimes(1);
    poller.stop();
  });

  it('polls again on interval', () => {
    jest.useFakeTimers();
    const fetcher = jest.fn().mockResolvedValue(quote());
    const poller = new QuotePoller(fetcher, 1000);

    poller.subscribe(sym, jest.fn());
    expect(fetcher).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(1000);
    expect(fetcher).toHaveBeenCalledTimes(2);

    jest.advanceTimersByTime(1000);
    expect(fetcher).toHaveBeenCalledTimes(3);

    poller.stop();
  });

  it('shares one timer across listeners of same symbol', () => {
    jest.useFakeTimers();
    const fetcher = jest.fn().mockResolvedValue(quote());
    const poller = new QuotePoller(fetcher, 1000);

    poller.subscribe(sym, jest.fn());
    poller.subscribe(sym, jest.fn());
    jest.advanceTimersByTime(1000);

    expect(fetcher).toHaveBeenCalledTimes(3);
    poller.stop();
  });

  it('stops polling when last listener unsubscribes', () => {
    jest.useFakeTimers();
    const fetcher = jest.fn().mockResolvedValue(quote());
    const poller = new QuotePoller(fetcher, 1000);

    const unsub = poller.subscribe(sym, jest.fn());
    unsub();
    jest.advanceTimersByTime(5000);

    expect(fetcher).toHaveBeenCalledTimes(1);
    poller.stop();
  });

  it('routes fetch errors to the error handler without throwing', async () => {
    const fetcher = jest.fn().mockRejectedValue(new Error('boom'));
    const onError = jest.fn();
    const poller = new QuotePoller(fetcher, 100000, onError);

    poller.subscribe(sym, jest.fn());
    await flush();

    expect(onError).toHaveBeenCalledTimes(1);
    poller.stop();
  });
});
