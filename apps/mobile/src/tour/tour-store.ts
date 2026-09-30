import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TOUR_STEPS } from './steps';

const doneKey = (userId: string) => `tour_done:${userId}`;

export async function isTourDone(userId: string): Promise<boolean> {
  try {
    return !!(await AsyncStorage.getItem(doneKey(userId)));
  } catch {
    return false;
  }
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
    if (userId) AsyncStorage.setItem(doneKey(userId), '1').catch(() => undefined);
    set({ active: false, index: 0 });
  },
}));
