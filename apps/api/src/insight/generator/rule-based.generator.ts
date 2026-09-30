import { Injectable } from '@nestjs/common';
import { D } from '../../common/prisma/decimal';
import { formatPct } from '../format';
import { GeneratedInsight, LessonOption, MarketFacts } from '../insight.types';
import { InsightGenerator } from './insight-generator.interface';

@Injectable()
export class RuleBasedInsightGenerator implements InsightGenerator {
  readonly source = 'rules' as const;

  async generate(facts: MarketFacts, lessons: LessonOption[]): Promise<GeneratedInsight> {
    return {
      summary: `${facts.symbol} ${this.rangeText(facts)} işlem görüyor. ${this.smaText(facts)}`,
      price: this.priceText(facts),
      volume: `Son tam işlem gününde IEX hacmi 20 günlük ortalamanın ${this.volumeText(facts)}.`,
      relatedLessonId: this.pickLesson(facts, lessons),
    };
  }

  private rangeText(f: MarketFacts): string {
    if (f.rangePosition.greaterThanOrEqualTo('0.9')) return '52 haftalık zirvesine yakın';
    if (f.rangePosition.greaterThanOrEqualTo('0.5')) return '52 haftalık aralığının üst yarısında';
    if (f.rangePosition.greaterThan('0.1')) return '52 haftalık aralığının alt yarısında';
    return '52 haftalık dibine yakın';
  }

  private smaText(f: MarketFacts): string {
    if (f.vsSma5Pct.abs().lessThan(1)) return 'Fiyat son 5 günün ortalamasına yakın.';
    const side = f.vsSma5Pct.isPositive() ? 'üzerinde' : 'altında';
    return `Fiyat son 5 günün ortalamasının %${formatPct(f.vsSma5Pct)} ${side}.`;
  }

  private priceText(f: MarketFacts): string {
    const fromLow = f.low52.isZero() ? D(0) : f.price.minus(f.low52).dividedBy(f.low52).times(100);
    if (f.fromHighPct.lessThan('0.5')) {
      return `52 hafta zirvesinde ya da çok yakınında; dibinin %${formatPct(fromLow)} üzerinde.`;
    }
    return `52 hafta zirvesine yaklaşık %${formatPct(f.fromHighPct)} uzaklıkta; dibinin %${formatPct(fromLow)} üzerinde.`;
  }

  private volumeText(f: MarketFacts): string {
    if (f.volumeRatio.greaterThanOrEqualTo('1.5')) return 'belirgin şekilde üzerindeydi';
    if (f.volumeRatio.greaterThanOrEqualTo('1.1')) return 'biraz üzerindeydi';
    if (f.volumeRatio.greaterThan('0.9')) return 'yakınındaydı';
    if (f.volumeRatio.greaterThan('0.6')) return 'biraz altındaydı';
    return 'belirgin şekilde altındaydı';
  }

  private pickLesson(f: MarketFacts, lessons: LessonOption[]): string | null {
    const allowed = new Set(lessons.map((l) => l.id));
    const candidates: string[] = [];
    if (f.volumeRatio.greaterThanOrEqualTo('1.5') || f.volumeRatio.lessThanOrEqualTo('0.6')) candidates.push('l-3-5');
    if (f.rangePosition.greaterThanOrEqualTo('0.9') || f.rangePosition.lessThanOrEqualTo('0.1')) candidates.push('l-3-4');
    if (f.vsSma5Pct.abs().greaterThanOrEqualTo(3)) candidates.push('l-3-6');
    candidates.push('l-3-3');
    return candidates.find((id) => allowed.has(id)) ?? null;
  }
}
