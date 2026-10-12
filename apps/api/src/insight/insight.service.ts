import { Inject, Injectable, Logger } from '@nestjs/common';
import { MarketQuoteService } from '../marketdata/market-quote.service';
import { MarketCandlesService } from '../marketdata/market-candles.service';
import { PortfolioService } from '../portfolio/portfolio.service';
import { EducationService } from '../education/education.service';
import { D } from '../common/prisma/decimal';
import { Language } from '../common/i18n/language';
import { computeMarketFacts } from './market-facts';
import { formatPct } from './format';
import { isSafeInsight } from './insight-guard';
import { INSIGHT_GENERATOR, InsightGenerator } from './generator/insight-generator.interface';
import { RuleBasedInsightGenerator } from './generator/rule-based.generator';
import { GeneratedInsight, InsightPoint, InsightSource, InsightView, LessonOption, MarketFacts } from './insight.types';

const TTL_MS = 60 * 60 * 1000;
const CONCENTRATION_PCT = 25;
const LESSON_IDS = ['l-3-8', 'l-10-4', 'l-5-4', 'l-5-6', 'l-5-8', 'l-6-2', 'l-6-11'];
const DIVERSIFY_LESSON = 'l-3-8';

const TEXT = {
  tr: {
    price: 'Fiyat',
    volume: 'Hacim',
    portfolio: 'Portföyünüz',
    notHeld: 'Bu hisse portföyünüzde bulunmuyor.',
    weight: (pct: string) => `Portföydeki payı ${pct}.`,
    concentrated: (pct: string) => `Portföydeki payı ${pct}; tek hissede yoğunlaşma riski var.`,
  },
  en: {
    price: 'Price',
    volume: 'Volume',
    portfolio: 'Your portfolio',
    notHeld: 'This stock is not in your portfolio.',
    weight: (pct: string) => `It makes up ${pct} of the portfolio.`,
    concentrated: (pct: string) => `It makes up ${pct} of the portfolio; there is a concentration risk in a single stock.`,
  },
};

interface MarketInsight {
  source: InsightSource;
  generatedAt: Date;
  content: GeneratedInsight;
}

interface CacheEntry {
  value: MarketInsight;
  expires: number;
}

@Injectable()
export class InsightService {
  private readonly logger = new Logger(InsightService.name);
  private readonly cache = new Map<string, CacheEntry>();
  private readonly inflight = new Map<string, Promise<MarketInsight | null>>();

  constructor(
    @Inject(INSIGHT_GENERATOR) private readonly generator: InsightGenerator,
    private readonly fallback: RuleBasedInsightGenerator,
    private readonly quotes: MarketQuoteService,
    private readonly candles: MarketCandlesService,
    private readonly portfolio: PortfolioService,
    private readonly education: EducationService,
  ) {}

  async getInsight(userId: string, symbol: string, lang: Language): Promise<InsightView | null> {
    const key = symbol.toUpperCase();
    const market = await this.marketInsight(key, lang);
    if (!market) {
      return null;
    }

    const holding = await this.holdingPoint(userId, key, lang);
    const lessonId = holding.concentrated ? DIVERSIFY_LESSON : market.content.relatedLessonId;
    const lesson = lessonId ? this.education.lessonRef(lessonId, lang) : null;
    const locked = lesson ? !(await this.education.canOpen(userId, lesson.id)) : false;

    return {
      symbol: key,
      source: market.source,
      generatedAt: market.generatedAt.toISOString(),
      summary: market.content.summary,
      points: [
        { label: TEXT[lang].price, text: market.content.price },
        { label: TEXT[lang].volume, text: market.content.volume },
        holding.point,
      ],
      relatedLesson: lesson ? { ...lesson, locked } : null,
    };
  }

  private lessonOptions(lang: Language): LessonOption[] {
    return LESSON_IDS.map((id) => this.education.lessonRef(id, lang)).filter((l): l is LessonOption => l !== null);
  }

  private marketInsight(symbol: string, lang: Language): Promise<MarketInsight | null> {
    const key = `${symbol}:${lang}`;
    const hit = this.cache.get(key);
    if (hit && hit.expires > Date.now()) {
      return Promise.resolve(hit.value);
    }
    const pending = this.inflight.get(key);
    if (pending) {
      return pending;
    }
    const promise = this.buildMarketInsight(symbol, lang).finally(() => this.inflight.delete(key));
    this.inflight.set(key, promise);
    return promise;
  }

  private async buildMarketInsight(symbol: string, lang: Language): Promise<MarketInsight | null> {
    const [quote, daily] = await Promise.all([this.quotes.getQuote(symbol), this.candles.getCandles(symbol, '1Y')]);
    if (!quote) {
      return null;
    }
    const facts = computeMarketFacts(symbol, quote.price, daily);
    if (!facts) {
      return null;
    }

    const lessons = this.lessonOptions(lang);
    let source: InsightSource = this.generator.source;
    let content = await this.tryGenerate(this.generator, facts, lessons, lang);
    if (!content && this.generator !== this.fallback) {
      source = this.fallback.source;
      content = await this.tryGenerate(this.fallback, facts, lessons, lang);
    }
    if (!content) {
      return null;
    }

    const allowed = new Set(lessons.map((l) => l.id));
    if (content.relatedLessonId && !allowed.has(content.relatedLessonId)) {
      content = { ...content, relatedLessonId: null };
    }

    const value: MarketInsight = { source, generatedAt: new Date(), content };
    this.cache.set(`${symbol}:${lang}`, { value, expires: Date.now() + TTL_MS });
    return value;
  }

  private async tryGenerate(
    generator: InsightGenerator,
    facts: MarketFacts,
    lessons: LessonOption[],
    lang: Language,
  ): Promise<GeneratedInsight | null> {
    try {
      const content = await generator.generate(facts, lessons, lang);
      if (isSafeInsight(content, lang)) {
        return content;
      }
      this.logger.warn(`Insight for ${facts.symbol} rejected by guard (${generator.source})`);
    } catch (error) {
      this.logger.warn(`Insight generation failed for ${facts.symbol} (${generator.source}): ${String(error)}`);
    }
    return null;
  }

  private async holdingPoint(userId: string, symbol: string, lang: Language): Promise<{ point: InsightPoint; concentrated: boolean }> {
    const [positions, summary] = await Promise.all([
      this.portfolio.listPositionViews(userId),
      this.portfolio.getSummary(userId),
    ]);
    const position = positions.find((p) => p.symbol.toUpperCase() === symbol);
    const bucket = position ? summary.byCurrency.find((b) => b.currency === position.currency) : undefined;
    if (!position || !position.marketValue || !bucket || D(bucket.equity).isZero()) {
      return { point: { label: TEXT[lang].portfolio, text: TEXT[lang].notHeld }, concentrated: false };
    }

    const weight = D(position.marketValue).dividedBy(bucket.equity).times(100);
    const concentrated = weight.greaterThanOrEqualTo(CONCENTRATION_PCT);
    const pct = formatPct(weight, lang);
    const text = concentrated ? TEXT[lang].concentrated(pct) : TEXT[lang].weight(pct);
    return { point: { label: TEXT[lang].portfolio, text }, concentrated };
  }
}
