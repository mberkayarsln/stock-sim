import { D } from '../common/prisma/decimal';
import { Candle } from '../marketdata/domain/candle';
import { computeMarketFacts } from './market-facts';
import { RuleBasedInsightGenerator } from './generator/rule-based.generator';
import { isSafeInsight } from './insight-guard';

const DAY = 24 * 60 * 60 * 1000;

function series(count: number, end: Date, close = 100, volume = 1000): Candle[] {
  return Array.from({ length: count }, (_, i) => ({
    t: new Date(end.getTime() - (count - i) * DAY),
    o: D(close),
    h: D(close + 1),
    l: D(close - 1),
    c: D(close),
    v: D(volume),
  }));
}

describe('computeMarketFacts', () => {
  const now = new Date('2026-09-30T18:00:00Z');

  it('returns null with too little history', () => {
    expect(computeMarketFacts('abc', D(100), series(10, now), now)).toBeNull();
  });

  it('uses the last complete day for volume and ignores today', () => {
    const candles = series(30, now);
    candles[candles.length - 1].v = D(3000);
    candles.push({ t: now, o: D(100), h: D(100), l: D(100), c: D(100), v: D(50) });
    const facts = computeMarketFacts('abc', D(100), candles, now)!;
    expect(facts.symbol).toBe('ABC');
    expect(facts.lastVolume.toString()).toBe('3000');
    expect(facts.volumeRatio.toString()).toBe('3');
  });

  it('measures distance from the 52 week high', () => {
    const candles = series(30, now);
    candles[5].h = D(200);
    const facts = computeMarketFacts('abc', D(150), candles, now)!;
    expect(facts.fromHighPct.toString()).toBe('25');
  });
});

describe('RuleBasedInsightGenerator', () => {
  it('produces guarded descriptive text and a whitelisted lesson', async () => {
    const now = new Date('2026-09-30T18:00:00Z');
    const candles = series(30, now);
    candles[candles.length - 1].v = D(2000);
    const facts = computeMarketFacts('abc', D(100), candles, now)!;
    const lessons = [{ id: 'l-3-5', code: '3.5', title: 'Hacim' }];
    const insight = await new RuleBasedInsightGenerator().generate(facts, lessons, 'tr');
    expect(isSafeInsight(insight, 'tr')).toBe(true);
    expect(insight.volume).toContain('belirgin şekilde üzerindeydi');
    expect(insight.relatedLessonId).toBe('l-3-5');
  });

  it('produces English text', async () => {
    const now = new Date('2026-09-30T18:00:00Z');
    const candles = series(30, now);
    candles[candles.length - 1].v = D(2000);
    const facts = computeMarketFacts('abc', D(100), candles, now)!;
    const insight = await new RuleBasedInsightGenerator().generate(facts, [], 'en');
    expect(isSafeInsight(insight, 'en')).toBe(true);
    expect(insight.volume).toBe('On the last full trading day, IEX volume was well above its 20-day average.');
    expect(insight.summary).toMatch(/^ABC is trading /);
  });
});

describe('isSafeInsight', () => {
  it('rejects advice words', () => {
    const of = (summary: string) => ({ summary, price: '', volume: '', relatedLessonId: null });
    expect(isSafeInsight(of('Şimdi almalısın.'), 'tr')).toBe(false);
    expect(isSafeInsight(of('Fiyat hedefi 200.'), 'tr')).toBe(false);
    expect(isSafeInsight(of('Fiyat ortalamaya yakın.'), 'tr')).toBe(true);
    expect(isSafeInsight(of('Investors should buy now.'), 'en')).toBe(false);
    expect(isSafeInsight(of('The price target is 200.'), 'en')).toBe(false);
    expect(isSafeInsight(of('The price is close to its average.'), 'en')).toBe(true);
  });
});
