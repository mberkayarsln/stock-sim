import { Injectable } from '@nestjs/common';
import { D } from '../../common/prisma/decimal';
import { Language } from '../../common/i18n/language';
import { formatPct } from '../format';
import { GeneratedInsight, LessonOption, MarketFacts } from '../insight.types';
import { InsightGenerator } from './insight-generator.interface';

type RangeLevel = 'high' | 'upper' | 'lower' | 'low';
type VolumeLevel = 'farAbove' | 'above' | 'near' | 'below' | 'farBelow';

const TEXT = {
  tr: {
    range: {
      high: '52 haftalık zirvesine yakın',
      upper: '52 haftalık aralığının üst yarısında',
      lower: '52 haftalık aralığının alt yarısında',
      low: '52 haftalık dibine yakın',
    } as Record<RangeLevel, string>,
    summary: (symbol: string, range: string, sma: string) => `${symbol} ${range} işlem görüyor. ${sma}`,
    smaNear: 'Fiyat son 5 günün ortalamasına yakın.',
    smaAway: (pct: string, above: boolean) => `Fiyat son 5 günün ortalamasının ${pct} ${above ? 'üzerinde' : 'altında'}.`,
    atHigh: (fromLow: string) => `52 hafta zirvesinde ya da çok yakınında; dibinin ${fromLow} üzerinde.`,
    fromHigh: (fromHigh: string, fromLow: string) => `52 hafta zirvesine yaklaşık ${fromHigh} uzaklıkta; dibinin ${fromLow} üzerinde.`,
    volume: (level: string) => `Son tam işlem gününde IEX hacmi 20 günlük ortalamanın ${level}.`,
    volumeLevel: {
      farAbove: 'belirgin şekilde üzerindeydi',
      above: 'biraz üzerindeydi',
      near: 'yakınındaydı',
      below: 'biraz altındaydı',
      farBelow: 'belirgin şekilde altındaydı',
    } as Record<VolumeLevel, string>,
  },
  en: {
    range: {
      high: 'near its 52-week high',
      upper: 'in the upper half of its 52-week range',
      lower: 'in the lower half of its 52-week range',
      low: 'near its 52-week low',
    } as Record<RangeLevel, string>,
    summary: (symbol: string, range: string, sma: string) => `${symbol} is trading ${range}. ${sma}`,
    smaNear: 'The price is close to its 5-day average.',
    smaAway: (pct: string, above: boolean) => `The price is ${pct} ${above ? 'above' : 'below'} its 5-day average.`,
    atHigh: (fromLow: string) => `At or very close to its 52-week high; ${fromLow} above its low.`,
    fromHigh: (fromHigh: string, fromLow: string) => `About ${fromHigh} below its 52-week high; ${fromLow} above its low.`,
    volume: (level: string) => `On the last full trading day, IEX volume was ${level} its 20-day average.`,
    volumeLevel: {
      farAbove: 'well above',
      above: 'slightly above',
      near: 'close to',
      below: 'slightly below',
      farBelow: 'well below',
    } as Record<VolumeLevel, string>,
  },
};

@Injectable()
export class RuleBasedInsightGenerator implements InsightGenerator {
  readonly source = 'rules' as const;

  async generate(facts: MarketFacts, lessons: LessonOption[], lang: Language): Promise<GeneratedInsight> {
    const text = TEXT[lang];
    return {
      summary: text.summary(facts.symbol, text.range[this.rangeLevel(facts)], this.smaText(facts, lang)),
      price: this.priceText(facts, lang),
      volume: text.volume(text.volumeLevel[this.volumeLevel(facts)]),
      relatedLessonId: this.pickLesson(facts, lessons),
    };
  }

  private rangeLevel(f: MarketFacts): RangeLevel {
    if (f.rangePosition.greaterThanOrEqualTo('0.9')) return 'high';
    if (f.rangePosition.greaterThanOrEqualTo('0.5')) return 'upper';
    if (f.rangePosition.greaterThan('0.1')) return 'lower';
    return 'low';
  }

  private smaText(f: MarketFacts, lang: Language): string {
    if (f.vsSma5Pct.abs().lessThan(1)) return TEXT[lang].smaNear;
    return TEXT[lang].smaAway(formatPct(f.vsSma5Pct, lang), f.vsSma5Pct.isPositive());
  }

  private priceText(f: MarketFacts, lang: Language): string {
    const fromLow = f.low52.isZero() ? D(0) : f.price.minus(f.low52).dividedBy(f.low52).times(100);
    if (f.fromHighPct.lessThan('0.5')) {
      return TEXT[lang].atHigh(formatPct(fromLow, lang));
    }
    return TEXT[lang].fromHigh(formatPct(f.fromHighPct, lang), formatPct(fromLow, lang));
  }

  private volumeLevel(f: MarketFacts): VolumeLevel {
    if (f.volumeRatio.greaterThanOrEqualTo('1.5')) return 'farAbove';
    if (f.volumeRatio.greaterThanOrEqualTo('1.1')) return 'above';
    if (f.volumeRatio.greaterThan('0.9')) return 'near';
    if (f.volumeRatio.greaterThan('0.6')) return 'below';
    return 'farBelow';
  }

  private pickLesson(f: MarketFacts, lessons: LessonOption[]): string | null {
    const allowed = new Set(lessons.map((l) => l.id));
    const candidates: string[] = [];
    if (f.volumeRatio.greaterThanOrEqualTo('1.5') || f.volumeRatio.lessThanOrEqualTo('0.6')) candidates.push('l-5-8');
    if (f.rangePosition.greaterThanOrEqualTo('0.9') || f.rangePosition.lessThanOrEqualTo('0.1')) candidates.push('l-5-6');
    if (f.vsSma5Pct.abs().greaterThanOrEqualTo(3)) candidates.push('l-6-2');
    candidates.push('l-5-4');
    return candidates.find((id) => allowed.has(id)) ?? null;
  }
}
