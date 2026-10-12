import { addDays, currentStreak, istanbulDay } from './streak';

export const PROGRAM_WINDOW = 14;

export type ProgramDayState = 'done' | 'today' | 'tomorrow' | 'locked';

export interface ProgramState {
  streak: number;
  done: number;
  finished: boolean;
  next: { day: number; available: boolean; unlocksAt: Date | null } | null;
  days: { day: number; state: ProgramDayState }[];
  missed: boolean;
}

export function programState(completed: { day: number; completedAt: Date }[], now: Date, finished: boolean): ProgramState {
  const sorted = [...completed].sort((a, b) => a.day - b.day);
  const done = sorted.length;
  const today = istanbulDay(now);
  const lastDay = done > 0 ? istanbulDay(sorted[done - 1].completedAt) : null;
  const streak = currentStreak(new Set(sorted.map((r) => istanbulDay(r.completedAt))), today).current;

  let next: ProgramState['next'] = null;
  if (!finished) {
    const available = lastDay === null || lastDay < today;
    next = { day: done + 1, available, unlocksAt: available ? null : new Date(`${addDays(today, 1)}T00:00:00+03:00`) };
  }

  const focus = next?.day ?? Math.max(done, 1);
  const base = Math.floor((focus - 1) / PROGRAM_WINDOW) * PROGRAM_WINDOW;
  const days = Array.from({ length: PROGRAM_WINDOW }, (_, i) => {
    const day = base + i + 1;
    const state: ProgramDayState = day <= done ? 'done' : next && day === next.day ? (next.available ? 'today' : 'tomorrow') : 'locked';
    return { day, state };
  });

  return { streak, done, finished, next, days, missed: done > 0 && next !== null && streak === 0 };
}
