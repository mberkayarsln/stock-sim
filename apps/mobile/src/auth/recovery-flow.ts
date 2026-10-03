import { create } from 'zustand';

interface RecoveryFlowState {
  active: boolean;
  setActive: (active: boolean) => void;
}

export const useRecoveryFlow = create<RecoveryFlowState>((set) => ({
  active: false,
  setActive: (active) => set({ active }),
}));
