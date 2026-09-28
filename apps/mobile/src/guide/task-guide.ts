import { create } from 'zustand';
import { LessonTask } from '@/api/types';

export type GuideStepId =
  | 'pickStock'
  | 'watchStar'
  | 'tradeButton'
  | 'orderLimit'
  | 'orderSubmit'
  | 'chartToggle'
  | 'timeframe';

export interface ActiveGuide {
  lessonId: string;
  type: string;
  description: string;
  side: 'BUY' | 'SELL';
  orderType: 'MARKET' | 'LIMIT' | null;
  count: number | null;
  stepId: GuideStepId;
}

interface CompletedGuide {
  lessonId: string;
  description: string;
}

interface GuideState {
  active: ActiveGuide | null;
  completed: CompletedGuide | null;
  start: (lessonId: string, task: LessonTask) => void;
  advance: (stepId: GuideStepId) => void;
  clear: () => void;
  showCompleted: (completed: CompletedGuide) => void;
  dismissCompleted: () => void;
}

export const useTaskGuide = create<GuideState>((set) => ({
  active: null,
  completed: null,
  start: (lessonId, task) =>
    set({
      active: {
        lessonId,
        type: task.type,
        description: task.description,
        side: task.params?.side ?? 'BUY',
        orderType: task.params?.orderType ?? null,
        count: task.params?.count ?? null,
        stepId: 'pickStock',
      },
    }),
  advance: (stepId) => set((s) => (s.active ? { active: { ...s.active, stepId } } : s)),
  clear: () => set({ active: null }),
  showCompleted: (completed) => set({ completed }),
  dismissCompleted: () => set({ completed: null }),
}));

const ORDER_TASKS = new Set(['ORDER_FILLED', 'ORDER_PLACED', 'BUY_MORE', 'PARTIAL_SELL', 'DIVERSIFY']);

export function isOrderTask(type: string | undefined): boolean {
  return !!type && ORDER_TASKS.has(type);
}

export function startsFromHoldings(guide: ActiveGuide | null | undefined): boolean {
  return !!guide && (guide.type === 'BUY_MORE' || guide.type === 'PARTIAL_SELL' || guide.side === 'SELL');
}
