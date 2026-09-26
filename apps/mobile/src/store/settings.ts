import { create } from 'zustand';

export type ChangeDisplay = 'percent' | 'amount';

interface SettingsState {
  changeDisplay: ChangeDisplay;
  setChangeDisplay: (v: ChangeDisplay) => void;
  toggleChangeDisplay: () => void;
}

export const useSettings = create<SettingsState>((set) => ({
  changeDisplay: 'percent',
  setChangeDisplay: (changeDisplay) => set({ changeDisplay }),
  toggleChangeDisplay: () =>
    set((s) => ({
      changeDisplay: s.changeDisplay === 'percent' ? 'amount' : 'percent',
    })),
}));
