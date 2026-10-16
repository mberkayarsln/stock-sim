import { EventEmitter2 } from '@nestjs/event-emitter';
import { Prisma } from '@prisma/client';
import { Quote } from './domain/quote';
import { PRICE_TICK } from './events';
import { PriceCache } from './price-cache';
import { MarketDataProvider } from './provider/market-data-provider.interface';
import { StockOverflowPoller } from './stock-overflow.poller';

const quote = (symbol: string, price: string, at: string): Quote => ({ symbol, price: new Prisma.Decimal(price), at: new Date(at) });

function setup(overflow: string[], snapshots: Quote[][]) {
  const emitter = { emit: jest.fn() } as unknown as EventEmitter2;
  const cache = new PriceCache(emitter);
  const getSnapshots = jest.fn();
  snapshots.forEach((batch) => getSnapshots.mockResolvedValueOnce(batch));
  const provider = { overflow: jest.fn().mockReturnValue(overflow), getSnapshots } as unknown as MarketDataProvider;
  return { emitter, cache, getSnapshots, poller: new StockOverflowPoller(provider, cache) };
}

describe('StockOverflowPoller', () => {
  it('fetches every overflow symbol in one request and publishes the prices like stream ticks', async () => {
    const { emitter, cache, getSnapshots, poller } = setup(['AMZN', 'TSLA'], [[quote('AMZN', '231.5', '2026-10-16T14:00:00Z'), quote('TSLA', '402.1', '2026-10-16T14:00:01Z')]]);
    await poller.poll();
    expect(getSnapshots).toHaveBeenCalledWith(['AMZN', 'TSLA']);
    expect(cache.get('AMZN')?.price.toString()).toBe('231.5');
    expect(emitter.emit).toHaveBeenCalledWith(PRICE_TICK, expect.objectContaining({ symbol: 'TSLA' }));
  });

  it('publishes a symbol again only when a newer trade arrives', async () => {
    const first = quote('AMZN', '231.5', '2026-10-16T14:00:00Z');
    const { emitter, poller } = setup(['AMZN'], [[first], [first], [quote('AMZN', '231.7', '2026-10-16T14:00:04Z')]]);
    await poller.poll();
    await poller.poll();
    expect(emitter.emit).toHaveBeenCalledTimes(1);
    await poller.poll();
    expect(emitter.emit).toHaveBeenCalledTimes(2);
  });

  it('does nothing when every symbol fits in the stream', async () => {
    const { getSnapshots, poller } = setup([], []);
    await poller.poll();
    expect(getSnapshots).not.toHaveBeenCalled();
  });
});
