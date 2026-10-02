import { Language } from '../../common/i18n/language';
import { GeneratedInsight, InsightSource, LessonOption, MarketFacts } from '../insight.types';

export const INSIGHT_GENERATOR = Symbol('INSIGHT_GENERATOR');

export interface InsightGenerator {
  readonly source: InsightSource;
  generate(facts: MarketFacts, lessons: LessonOption[], lang: Language): Promise<GeneratedInsight>;
}
