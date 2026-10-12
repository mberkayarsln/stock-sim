import { addDays, currentStreak, istanbulDay } from './streak';

export const PROGRAM_LENGTH = 14;
export const PROGRAM_MILESTONE = 7;

export type ProgramDayState = 'done' | 'today' | 'tomorrow' | 'locked';

export interface ProgramState {
  streak: number;
  done: number;
  next: { day: number; available: boolean; unlocksAt: Date | null } | null;
  days: ProgramDayState[];
  missed: boolean;
  milestone: boolean;
}

export function programState(completed: { day: number; completedAt: Date }[], now: Date): ProgramState {
  const sorted = [...completed].sort((a, b) => a.day - b.day);
  const done = sorted.length;
  const today = istanbulDay(now);
  const lastDay = done > 0 ? istanbulDay(sorted[done - 1].completedAt) : null;
  const streak = currentStreak(new Set(sorted.map((r) => istanbulDay(r.completedAt))), today).current;

  let next: ProgramState['next'] = null;
  if (done < PROGRAM_LENGTH) {
    const available = lastDay === null || lastDay < today;
    next = { day: done + 1, available, unlocksAt: available ? null : new Date(`${addDays(today, 1)}T00:00:00+03:00`) };
  }

  const days = Array.from({ length: PROGRAM_LENGTH }, (_, i): ProgramDayState => {
    const day = i + 1;
    if (day <= done) return 'done';
    if (next && day === next.day) return next.available ? 'today' : 'tomorrow';
    return 'locked';
  });

  return {
    streak,
    done,
    next,
    days,
    missed: done > 0 && next !== null && streak === 0,
    milestone: done === PROGRAM_MILESTONE,
  };
}
