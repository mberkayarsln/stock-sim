import { EventEmitter2 } from '@nestjs/event-emitter';
import { Prisma } from '@prisma/client';
import { PriceCache } from './price-cache';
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
