import { readdirSync, readFileSync } from 'fs';
import { join, resolve } from 'path';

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

export type VisualType = (typeof VISUAL_TYPES)[number];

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

interface RawLesson {
  code: string;
  version: number;
  title: string;
  durationMin: number;
  objective: string;
  cards: Card[];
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
    if (card.visual && !VISUAL_TYPES.includes(card.visual.type)) {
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
    cards: raw.cards,
    quiz: raw.quiz.map((q) => ({ question: q.question, options: q.options, correct: q.correctIndex, explanation: q.explanation })),
    task: raw.task ? { type: raw.task.type, description: raw.task.text, target: raw.task.target, params: raw.task.params } : undefined,
  };
}

function loadLevels(): Level[] {
  const files = readdirSync(CONTENT_DIR).filter((f) => /^level-\d+\.json$/.test(f));
  return files
    .map((file) => {
      const raw = JSON.parse(readFileSync(join(CONTENT_DIR, file), 'utf8')) as RawLevel;
      const lessons = raw.lessons.map((l) => toLesson(raw.level, l, file));
      return { n: raw.level, id: `lvl-${raw.level}`, title: raw.title, sub: raw.sub, soon: lessons.length === 0, lessons };
    })
    .sort((a, b) => a.n - b.n);
}

export const LEVELS: Level[] = loadLevels();

export const LESSON_BY_ID = new Map<string, { level: Level; lesson: Lesson }>();
for (const level of LEVELS) {
  for (const lesson of level.lessons) {
    LESSON_BY_ID.set(lesson.id, { level, lesson });
  }
}

export const LESSON_ORDER: string[] = LEVELS.flatMap((l) => l.lessons.map((x) => x.id));
