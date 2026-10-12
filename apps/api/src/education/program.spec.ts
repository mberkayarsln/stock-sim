import { programState } from './program';

const at = (iso: string) => new Date(iso);
const doneOn = (days: string[]) => days.map((d, i) => ({ day: i + 1, completedAt: at(`${d}T09:00:00Z`) }));
const states = (s: ReturnType<typeof programState>) => s.days.map((d) => d.state);

describe('programState', () => {
  it('opens day 1 at the start', () => {
    const s = programState([], at('2026-10-11T10:00:00Z'), false);
    expect(s).toMatchObject({ streak: 0, done: 0, finished: false, next: { day: 1, available: true, unlocksAt: null }, missed: false });
    expect(states(s).slice(0, 3)).toEqual(['today', 'locked', 'locked']);
    expect(s.days[0].day).toBe(1);
  });

  it('opens the next day only on the next calendar day in Türkiye', () => {
    const s = programState(doneOn(['2026-10-11']), at('2026-10-11T15:00:00Z'), false);
    expect(s.next).toEqual({ day: 2, available: false, unlocksAt: at('2026-10-11T21:00:00Z') });
    expect(states(s).slice(0, 3)).toEqual(['done', 'tomorrow', 'locked']);
    expect(s.streak).toBe(1);

    const later = programState(doneOn(['2026-10-11']), at('2026-10-11T21:30:00Z'), false);
    expect(later.next).toEqual({ day: 2, available: true, unlocksAt: null });
  });

  it('keeps finished days but resets the streak after a missed day', () => {
    const s = programState(doneOn(['2026-10-05', '2026-10-06', '2026-10-07', '2026-10-08']), at('2026-10-10T10:00:00Z'), false);
    expect(s).toMatchObject({ streak: 0, done: 4, missed: true, next: { day: 5, available: true } });
  });

  it('counts consecutive days as the streak', () => {
    const s = programState(doneOn(['2026-10-07', '2026-10-08', '2026-10-09', '2026-10-10', '2026-10-11']), at('2026-10-11T12:00:00Z'), false);
    expect(s).toMatchObject({ streak: 5, done: 5, missed: false });
  });

  it('keeps going past two weeks and shows the current two-week window', () => {
    const fourteen = Array.from({ length: 14 }, (_, i) => `2026-10-${String(i + 1).padStart(2, '0')}`);
    const s = programState(doneOn(fourteen), at('2026-10-15T12:00:00Z'), false);
    expect(s.next).toEqual({ day: 15, available: true, unlocksAt: null });
    expect(s.days.map((d) => d.day)).toEqual(Array.from({ length: 14 }, (_, i) => i + 15));
    expect(states(s)[0]).toBe('today');
  });

  it('stops when every lesson is complete', () => {
    const s = programState(doneOn(['2026-10-10', '2026-10-11']), at('2026-10-12T12:00:00Z'), true);
    expect(s.finished).toBe(true);
    expect(s.next).toBeNull();
    expect(s.missed).toBe(false);
    expect(states(s).slice(0, 2)).toEqual(['done', 'done']);
  });
});
