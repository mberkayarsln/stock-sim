import { Inject, Injectable, Logger } from '@nestjs/common';
import { MarketQuoteService } from '../marketdata/market-quote.service';
import { MarketCandlesService } from '../marketdata/market-candles.service';
import { PortfolioService } from '../portfolio/portfolio.service';
import { EducationService } from '../education/education.service';
import { D } from '../common/prisma/decimal';
import { computeMarketFacts } from './market-facts';
import { formatPct } from './format';
import { isSafeInsight } from './insight-guard';
import { INSIGHT_GENERATOR, InsightGenerator } from './generator/insight-generator.interface';
import { RuleBasedInsightGenerator } from './generator/rule-based.generator';
import { GeneratedInsight, InsightPoint, InsightSource, InsightView, LessonOption, MarketFacts } from './insight.types';

const TTL_MS = 60 * 60 * 1000;
const CONCENTRATION_PCT = 25;
const LESSON_IDS = ['l-2-4', 'l-2-5', 'l-3-3', 'l-3-4', 'l-3-5', 'l-3-6', 'l-3-8'];
const DIVERSIFY_LESSON = 'l-2-4';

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

  async getInsight(userId: string, symbol: string): Promise<InsightView | null> {
    const key = symbol.toUpperCase();
    const market = await this.marketInsight(key);
    if (!market) {
      return null;
    }

    const holding = await this.holdingPoint(userId, key);
    const lessonId = holding.concentrated ? DIVERSIFY_LESSON : market.content.relatedLessonId;
    const lesson = lessonId ? this.education.lessonRef(lessonId) : null;
    const locked = lesson ? !(await this.education.canOpen(userId, lesson.id)) : false;

    return {
      symbol: key,
      source: market.source,
      generatedAt: market.generatedAt.toISOString(),
      summary: market.content.summary,
      points: [
        { label: 'Fiyat', text: market.content.price },
        { label: 'Hacim', text: market.content.volume },
        holding.point,
      ],
      relatedLesson: lesson ? { ...lesson, locked } : null,
    };
  }

  private lessonOptions(): LessonOption[] {
    return LESSON_IDS.map((id) => this.education.lessonRef(id)).filter((l): l is LessonOption => l !== null);
  }

  private marketInsight(symbol: string): Promise<MarketInsight | null> {
    const hit = this.cache.get(symbol);
    if (hit && hit.expires > Date.now()) {
      return Promise.resolve(hit.value);
    }
    const pending = this.inflight.get(symbol);
    if (pending) {
      return pending;
    }
    const promise = this.buildMarketInsight(symbol).finally(() => this.inflight.delete(symbol));
    this.inflight.set(symbol, promise);
    return promise;
  }

  private async buildMarketInsight(symbol: string): Promise<MarketInsight | null> {
    const [quote, daily] = await Promise.all([this.quotes.getQuote(symbol), this.candles.getCandles(symbol, '1Y')]);
    if (!quote) {
      return null;
    }
    const facts = computeMarketFacts(symbol, quote.price, daily);
    if (!facts) {
      return null;
    }

    const lessons = this.lessonOptions();
    let source: InsightSource = this.generator.source;
    let content = await this.tryGenerate(this.generator, facts, lessons);
    if (!content && this.generator !== this.fallback) {
      source = this.fallback.source;
      content = await this.tryGenerate(this.fallback, facts, lessons);
    }
    if (!content) {
      return null;
    }

    const allowed = new Set(lessons.map((l) => l.id));
    if (content.relatedLessonId && !allowed.has(content.relatedLessonId)) {
      content = { ...content, relatedLessonId: null };
    }

    const value: MarketInsight = { source, generatedAt: new Date(), content };
    this.cache.set(symbol, { value, expires: Date.now() + TTL_MS });
    return value;
  }

  private async tryGenerate(
    generator: InsightGenerator,
    facts: MarketFacts,
    lessons: LessonOption[],
  ): Promise<GeneratedInsight | null> {
    try {
      const content = await generator.generate(facts, lessons);
      if (isSafeInsight(content)) {
        return content;
      }
      this.logger.warn(`Insight for ${facts.symbol} rejected by guard (${generator.source})`);
    } catch (error) {
      this.logger.warn(`Insight generation failed for ${facts.symbol} (${generator.source}): ${String(error)}`);
    }
    return null;
  }

  private async holdingPoint(userId: string, symbol: string): Promise<{ point: InsightPoint; concentrated: boolean }> {
    const [positions, summary] = await Promise.all([
      this.portfolio.listPositionViews(userId),
      this.portfolio.getSummary(userId),
    ]);
    const position = positions.find((p) => p.symbol.toUpperCase() === symbol);
    const bucket = position ? summary.byCurrency.find((b) => b.currency === position.currency) : undefined;
    if (!position || !position.marketValue || !bucket || D(bucket.equity).isZero()) {
      return { point: { label: 'Portföyün', text: 'Bu hisse portföyünüzde bulunmuyor.' }, concentrated: false };
    }

    const weight = D(position.marketValue).dividedBy(bucket.equity).times(100);
    const concentrated = weight.greaterThanOrEqualTo(CONCENTRATION_PCT);
    const text = concentrated
      ? `Portföydeki payı %${formatPct(weight)}; tek hissede yoğunlaşma riski var.`
      : `Portföydeki payı %${formatPct(weight)}.`;
    return { point: { label: 'Portföyün', text }, concentrated };
  }
}
