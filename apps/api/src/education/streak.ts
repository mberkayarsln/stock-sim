const DAY_FORMAT = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' });

export interface StreakState {
  current: number;
  todayDone: boolean;
}

export function istanbulDay(date: Date): string {
  return DAY_FORMAT.format(date);
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function previousDay(day: string): string {
  return addDays(day, -1);
}

export function currentStreak(days: Set<string>, today: string): StreakState {
  const todayDone = days.has(today);
  let cursor = todayDone ? today : previousDay(today);
  let current = 0;
  while (days.has(cursor)) {
    current += 1;
    cursor = previousDay(cursor);
  }
  return { current, todayDone };
}
