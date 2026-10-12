import { readdirSync, readFileSync } from 'fs';
import { join, resolve } from 'path';
import { Language } from '../common/i18n/language';

export const VISUAL_TYPES = [
  'bidAsk',
  'trend',
  'marketHours',
  'compare',
  'marketSpeed',
  'limitZone',
  'validity',
  'calc',
  'bars',
  'avgCost',
  'realizedPnl',
  'stagedBuy',
  'positionImpact',
  'accountValue',
  'candleAnatomy',
  'timeframes',
  'trendTypes',
  'supportResistance',
  'volume',
  'movingAverage',
  'rsi',
  'incomeStatement',
  'eps',
  'peRatio',
  'marketCap',
  'balanceSheet',
  'cashVsProfit',
  'earningsGap',
  'riskReturn',
  'riskReward',
  'tradePlan',
  'correlation',
  'dca',
  'rebalance',
  'compounding',
  'benchmark',
  'sectorCycle',
  'dividend',
  'stockSplit',
  'liquidity',
  'fxEffect',
  'econCalendar',
  'overtrading',
  'journalEntry',
  'leverage',
  'callOption',
  'illustration',
] as const;

export type VisualType = (typeof VISUAL_TYPES)[number] | `v-${number}-${number}-${number}`;

export function isVisualType(type: string): type is VisualType {
  return (VISUAL_TYPES as readonly string[]).includes(type) || /^v-\d+-\d+-\d+$/.test(type);
}

export interface Visual {
  type: VisualType;
  params?: Record<string, unknown>;
}

export interface Card {
  title: string;
  body: string;
  visual?: Visual;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

export type TaskType =
  | 'WATCH_ADD'
  | 'VIEW_DETAIL'
  | 'ORDER_FILLED'
  | 'ORDER_PLACED'
  | 'ORDER_CANCELLED'
  | 'BUY_MORE'
  | 'PARTIAL_SELL'
  | 'DIVERSIFY'
  | 'CHANGE_TIMEFRAME'
  | 'TOGGLE_CHART';

export interface TaskParams {
  side?: 'BUY' | 'SELL';
  orderType?: 'MARKET' | 'LIMIT';
  count?: number;
}

export interface Task {
  type: TaskType;
  description: string;
  target: string;
  params?: TaskParams;
}

export interface Lesson {
  id: string;
  code: string;
  version: number;
  title: string;
  goal: string;
  duration: number;
  cards: Card[];
  quiz: QuizQuestion[];
  task?: Task;
}

export interface Level {
  n: number;
  id: string;
  title: string;
  sub: string;
  soon: boolean;
  lessons: Lesson[];
}

interface RawCard extends Card {
  visualBrief?: string;
}

interface RawLesson {
  code: string;
  version: number;
  title: string;
  durationMin: number;
  objective: string;
  cards: RawCard[];
  quiz: { question: string; options: string[]; correctIndex: number; explanation: string }[];
  task?: { type: TaskType; text: string; target: string; params?: TaskParams };
}

interface RawLevel {
  level: number;
  title: string;
  sub: string;
  lessons: RawLesson[];
}

const CONTENT_DIR = resolve(__dirname, '../../content/education');

function toLesson(level: number, raw: RawLesson, file: string): Lesson {
  const order = raw.code.split('.')[1];
  if (!order || raw.cards.length === 0) {
    throw new Error(`${file}: invalid lesson ${raw.code}`);
  }
  for (const card of raw.cards) {
    if (card.visual && !isVisualType(card.visual.type)) {
      throw new Error(`${file}: ${raw.code} has an unknown visual type ${String(card.visual.type)}`);
    }
    if (card.visual?.type === 'illustration' && !/^[a-z0-9-]+$/.test(String(card.visual.params?.name ?? ''))) {
      throw new Error(`${file}: ${raw.code} has an illustration visual without a valid name`);
    }
  }
  for (const q of raw.quiz) {
    if (q.correctIndex < 0 || q.correctIndex >= q.options.length) {
      throw new Error(`${file}: ${raw.code} has an out-of-range correctIndex`);
    }
  }
  return {
    id: `l-${level}-${order}`,
    code: raw.code,
    version: raw.version,
    title: raw.title,
    goal: raw.objective,
    duration: raw.durationMin,
    cards: raw.cards.map(({ title, body, visual }) => (visual ? { title, body, visual } : { title, body })),
    quiz: raw.quiz.map((q) => ({ question: q.question, options: q.options, correct: q.correctIndex, explanation: q.explanation })),
    task: raw.task ? { type: raw.task.type, description: raw.task.text, target: raw.task.target, params: raw.task.params } : undefined,
  };
}

function loadLevels(lang: Language): Level[] {
  const pattern = lang === 'tr' ? /^level-\d+\.json$/ : new RegExp(`^level-\\d+\\.${lang}\\.json$`);
  const files = readdirSync(CONTENT_DIR).filter((f) => pattern.test(f));
  return files
    .map((file) => {
      const raw = JSON.parse(readFileSync(join(CONTENT_DIR, file), 'utf8')) as RawLevel;
      const lessons = raw.lessons.map((l) => toLesson(raw.level, l, file));
      return { n: raw.level, id: `lvl-${raw.level}`, title: raw.title, sub: raw.sub, soon: lessons.length === 0, lessons };
    })
    .sort((a, b) => a.n - b.n);
}

function shape(levels: Level[]): unknown {
  return levels.map((level) => ({
    n: level.n,
    lessons: level.lessons.map((l) => ({
      id: l.id,
      version: l.version,
      duration: l.duration,
      visuals: l.cards.map((c) => c.visual ?? null),
      quiz: l.quiz.map((q) => [q.options.length, q.correct]),
      task: l.task ? { type: l.task.type, target: l.task.target, params: l.task.params ?? null } : null,
    })),
  }));
}

export function assertSameShape(base: Level[], other: Level[], lang: Language): void {
  const a = JSON.stringify(shape(base));
  const b = JSON.stringify(shape(other));
  if (a !== b) {
    throw new Error(`Education content for "${lang}" does not match the structure of the Turkish content`);
  }
}

const TR_LEVELS = loadLevels('tr');
const EN_LEVELS = loadLevels('en');
assertSameShape(TR_LEVELS, EN_LEVELS, 'en');

export const CONTENT: Record<Language, Level[]> = { tr: TR_LEVELS, en: EN_LEVELS };

export const LEVELS: Level[] = TR_LEVELS;

function index(levels: Level[]): Map<string, { level: Level; lesson: Lesson }> {
  const map = new Map<string, { level: Level; lesson: Lesson }>();
  for (const level of levels) {
    for (const lesson of level.lessons) {
      map.set(lesson.id, { level, lesson });
    }
  }
  return map;
}

const BY_ID: Record<Language, Map<string, { level: Level; lesson: Lesson }>> = { tr: index(TR_LEVELS), en: index(EN_LEVELS) };

export const LESSON_BY_ID = BY_ID.tr;

export function lessonEntry(id: string, lang: Language): { level: Level; lesson: Lesson } | undefined {
  return BY_ID[lang].get(id);
}

export const LESSON_ORDER: string[] = LEVELS.flatMap((l) => l.lessons.map((x) => x.id));
