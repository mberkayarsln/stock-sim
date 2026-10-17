import { create } from 'zustand';
import { router } from 'expo-router';
import { ProFeature } from '@/api/types';

export interface ProGateContext {
  level?: { n: number; title: string; lessons: number };
  optionLesson?: boolean;
}

interface ProGateState {
  open: (feature: ProFeature, context?: ProGateContext) => void;
}

export const useProGate = create<ProGateState>(() => ({
  open: (feature, context = {}) => {
    const params: Record<string, string> = { feature };
    if (context.optionLesson) params.optionLesson = '1';
    if (context.level) {
      params.level = String(context.level.n);
      params.levelTitle = context.level.title;
      params.lessons = String(context.level.lessons);
    }
    router.push({ pathname: '/(app)/pro-lock', params });
  },
}));
