import { EventEmitter2 } from '@nestjs/event-emitter';
import { AppConfig } from '../../config/app-config';
import { OPTION_QUOTE } from '../events';
import { AlpacaOptionsStream, MAX_OPTION_STREAM_SYMBOLS, toLiveQuote } from './alpaca-options.stream';
import { OptionQuoteCache } from './option-quote-cache';

const SYMBOL = 'AAPL261016C00342500';

function setup(enabled = true) {
  const emitter = { emit: jest.fn() } as unknown as EventEmitter2;
  const cache = new OptionQuoteCache(emitter);
  const config = { OPTIONS_STREAM_ENABLED: enabled } as AppConfig;
  const stream = new AlpacaOptionsStream(config, cache);
  jest.spyOn(stream as unknown as { ensureConnection: () => void }, 'ensureConnection').mockImplementation(() => undefined);
  return { emitter, cache, stream };
}

describe('alpaca option stream', () => {
  it('maps a streamed quote with a string or date timestamp', () => {
    const base = { T: 'q', S: 'aapl261016c00342500', bp: 2.26, ap: 2.34, bs: 63, as: 1 };
    const fromString = toLiveQuote({ ...base, t: '2026-10-15T19:26:06.242Z' });
    expect(fromString).toMatchObject({ symbol: SYMBOL, bidSize: 63, askSize: 1 });
    expect(fromString?.mark?.toString()).toBe('2.3');
    expect(toLiveQuote({ ...base, t: new Date('2026-10-15T19:26:06.242Z') })?.at.toISOString()).toBe('2026-10-15T19:26:06.242Z');
    expect(toLiveQuote({ ...base, t: 'nonsense' })).toBeNull();
    expect(toLiveQuote({ T: 't', S: SYMBOL, t: '2026-10-15T19:26:06Z' })).toBeNull();
  });

  it('caches quotes only for subscribed contracts and announces them', () => {
    const { emitter, cache, stream } = setup();
    stream.subscribe([SYMBOL.toLowerCase()]);
    stream.receive([
      { T: 'q', S: SYMBOL, bp: 2.26, ap: 2.34, t: '2026-10-15T19:26:06Z' },
      { T: 'q', S: 'AAPL261016C00350000', bp: 0.14, ap: 0.19, t: '2026-10-15T19:26:06Z' },
    ]);
    expect(cache.get(SYMBOL)?.bid.toString()).toBe('2.26');
    expect(cache.get('AAPL261016C00350000')).toBeUndefined();
    expect(emitter.emit).toHaveBeenCalledWith(OPTION_QUOTE, expect.objectContaining({ symbol: SYMBOL }));

    stream.unsubscribe([SYMBOL]);
    expect(cache.get(SYMBOL)).toBeUndefined();
  });

  it('keeps the newest quote when an older one arrives late', () => {
    const { cache, stream } = setup();
    stream.subscribe([SYMBOL]);
    stream.receive([
      { T: 'q', S: SYMBOL, bp: 2.3, ap: 2.4, t: '2026-10-15T19:26:07Z' },
      { T: 'q', S: SYMBOL, bp: 2.1, ap: 2.2, t: '2026-10-15T19:26:05Z' },
    ]);
    expect(cache.get(SYMBOL)?.bid.toString()).toBe('2.3');
  });

  it('stays within the subscription cap and does nothing when disabled', () => {
    const { stream } = setup();
    const many = Array.from({ length: MAX_OPTION_STREAM_SYMBOLS + 5 }, (_, i) => `AAPL261016C${String(i).padStart(8, '0')}`);
    expect(stream.subscribe(many)).toHaveLength(MAX_OPTION_STREAM_SYMBOLS);
    expect(stream.size()).toBe(MAX_OPTION_STREAM_SYMBOLS);
    expect(stream.subscribe([many[0]])).toEqual([many[0]]);

    expect(setup(false).stream.subscribe([SYMBOL])).toEqual([]);
  });
});
