import { Prisma } from '@prisma/client';

export interface MarketFacts {
  symbol: string;
  price: Prisma.Decimal;
  high52: Prisma.Decimal;
  low52: Prisma.Decimal;
  rangePosition: Prisma.Decimal;
  fromHighPct: Prisma.Decimal;
  sma5: Prisma.Decimal;
  vsSma5Pct: Prisma.Decimal;
  lastVolume: Prisma.Decimal;
  avgVolume20: Prisma.Decimal;
  volumeRatio: Prisma.Decimal;
}

export interface LessonOption {
  id: string;
  code: string;
  title: string;
}

export interface GeneratedInsight {
  summary: string;
  price: string;
  volume: string;
  relatedLessonId: string | null;
}

export type InsightSource = 'rules' | 'ai';

export interface InsightPoint {
  label: string;
  text: string;
}

export interface InsightView {
  symbol: string;
  source: InsightSource;
  generatedAt: string;
  summary: string;
  points: InsightPoint[];
  relatedLesson: (LessonOption & { locked: boolean }) | null;
}
