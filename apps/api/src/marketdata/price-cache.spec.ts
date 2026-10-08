import { EventEmitter2 } from '@nestjs/event-emitter';
import { Prisma } from '@prisma/client';
import { PRICE_TTL_MS, PriceCache } from './price-cache';
import { PRICE_TICK } from './events';

describe('PriceCache', () => {
  let emitter: EventEmitter2;
  let cache: PriceCache;

  beforeEach(() => {
    emitter = new EventEmitter2();
    cache = new PriceCache(emitter);
  });

  it('stores and reads a quote case-insensitively', () => {
    cache.set({ symbol: 'AAPL', price: new Prisma.Decimal('341.02'), at: new Date() });
    expect(cache.get('aapl')?.price.toString()).toBe('341.02');
  });

  it('emits a price tick on set', () => {
    const spy = jest.fn();
    emitter.on(PRICE_TICK, spy);
    const quote = { symbol: 'MSFT', price: new Prisma.Decimal('500'), at: new Date() };
    cache.set(quote);
    expect(spy).toHaveBeenCalledWith(quote);
  });
});

describe('PriceCache expiry', () => {
  const quote = { symbol: 'AAPL', price: new Prisma.Decimal('1'), at: new Date() };
  let now: number;
  let cache: PriceCache;

  beforeEach(() => {
    now = 1_000_000;
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    cache = new PriceCache(new EventEmitter2());
  });

  afterEach(() => jest.restoreAllMocks());

  it('stops serving a quote older than the TTL', () => {
    cache.set(quote);
    now += PRICE_TTL_MS;
    expect(cache.get('AAPL')).toBeDefined();
    now += 1;
    expect(cache.get('AAPL')).toBeUndefined();
  });

  it('keeps a quote fresh while ticks keep arriving', () => {
    cache.set(quote);
    now += PRICE_TTL_MS - 1;
    cache.set(quote);
    now += PRICE_TTL_MS - 1;
    expect(cache.get('AAPL')).toBeDefined();
  });

  it('sweeps expired quotes out of memory', () => {
    cache.set(quote);
    cache.set({ ...quote, symbol: 'MSFT' });
    now += PRICE_TTL_MS + 1;
    cache.set({ ...quote, symbol: 'NVDA' });
    cache.sweep();
    expect(cache.size()).toBe(1);
  });
});
