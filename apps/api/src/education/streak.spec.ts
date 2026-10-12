import { currentStreak, istanbulDay } from './streak';

describe('currentStreak', () => {
  it('counts consecutive days ending today', () => {
    const days = new Set(['2026-10-09', '2026-10-10', '2026-10-11']);
    expect(currentStreak(days, '2026-10-11')).toEqual({ current: 3, todayDone: true });
  });

  it('keeps the streak alive when today has no lesson yet', () => {
    const days = new Set(['2026-10-09', '2026-10-10']);
    expect(currentStreak(days, '2026-10-11')).toEqual({ current: 2, todayDone: false });
  });

  it('resets after a missed day', () => {
    const days = new Set(['2026-10-07', '2026-10-08', '2026-10-10']);
    expect(currentStreak(days, '2026-10-11')).toEqual({ current: 1, todayDone: false });
    expect(currentStreak(days, '2026-10-12')).toEqual({ current: 0, todayDone: false });
  });

  it('crosses month and year boundaries', () => {
    const days = new Set(['2025-12-31', '2026-01-01']);
    expect(currentStreak(days, '2026-01-01')).toEqual({ current: 2, todayDone: true });
  });

  it('returns zero without progress', () => {
    expect(currentStreak(new Set(), '2026-10-11')).toEqual({ current: 0, todayDone: false });
  });
});

describe('istanbulDay', () => {
  it('uses Türkiye time for the day boundary', () => {
    expect(istanbulDay(new Date('2026-10-10T21:30:00Z'))).toBe('2026-10-11');
    expect(istanbulDay(new Date('2026-10-10T20:30:00Z'))).toBe('2026-10-10');
  });
});
