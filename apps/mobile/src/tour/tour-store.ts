import { create } from 'zustand';
import { isFirstRunDone, markFirstRunDone } from '@/onboarding/first-run';
import { TOUR_STEPS } from './steps';

export function isTourDone(userId: string): Promise<boolean> {
  return isFirstRunDone('tour', userId);
}

interface TourState {
  active: boolean;
  index: number;
  userId: string | null;
  start: (userId: string) => void;
  next: () => void;
  stop: () => void;
}

export const useTour = create<TourState>((set, get) => ({
  active: false,
  index: 0,
  userId: null,
  start: (userId) => set({ active: true, index: 0, userId }),
  next: () => {
    const { index } = get();
    if (index >= TOUR_STEPS.length - 1) {
      get().stop();
      return;
    }
    set({ index: index + 1 });
  },
  stop: () => {
    const { userId } = get();
    if (userId) markFirstRunDone('tour', userId);
    set({ active: false, index: 0 });
  },
}));
