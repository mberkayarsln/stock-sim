import { etTime, isComputable, periodInfo } from './periods';

describe('etTime', () => {
  it('converts New York wall time across daylight saving', () => {
    expect(etTime('2026-10-12', 9, 30).toISOString()).toBe('2026-10-12T13:30:00.000Z');
    expect(etTime('2026-12-14', 9, 30).toISOString()).toBe('2026-12-14T14:30:00.000Z');
  });
});

describe('periodInfo WEEK', () => {
  it('covers Monday open to Friday close', () => {
    const w = periodInfo('WEEK', new Date('2026-10-14T15:00:00Z'));
    expect(w.key).toBe('2026-W42');
    expect(w.startDay).toBe('2026-10-12');
    expect(w.startsAt.toISOString()).toBe('2026-10-12T13:30:00.000Z');
    expect(w.endsAt.toISOString()).toBe('2026-10-16T20:00:00.000Z');
    expect(w.nextStartsAt.toISOString()).toBe('2026-10-19T13:30:00.000Z');
  });

  it('keeps the finished week over the weekend and until Monday open', () => {
    expect(periodInfo('WEEK', new Date('2026-10-18T12:00:00Z')).key).toBe('2026-W42');
    expect(periodInfo('WEEK', new Date('2026-10-19T12:00:00Z')).key).toBe('2026-W42');
    expect(periodInfo('WEEK', new Date('2026-10-19T14:00:00Z')).key).toBe('2026-W43');
  });

  it('numbers the first ISO week of a year correctly', () => {
    expect(periodInfo('WEEK', new Date('2027-01-05T15:00:00Z')).key).toBe('2027-W01');
  });
});

describe('periodInfo MONTH and YEAR', () => {
  it('starts on the first trading day and ends on the last trading day', () => {
    const m = periodInfo('MONTH', new Date('2026-10-14T15:00:00Z'));
    expect(m.key).toBe('2026-10');
    expect(m.startDay).toBe('2026-10-01');
    expect(m.endsAt.toISOString()).toBe('2026-10-30T20:00:00.000Z');
    expect(m.nextStartsAt.toISOString()).toBe('2026-11-02T14:30:00.000Z');
  });

  it('handles the year boundary', () => {
    const y = periodInfo('YEAR', new Date('2026-12-31T22:00:00Z'));
    expect(y.key).toBe('2026');
    expect(y.endsAt.toISOString()).toBe('2026-12-31T21:00:00.000Z');
    expect(y.nextStartsAt.toISOString()).toBe('2027-01-01T14:30:00.000Z');
  });
});

describe('isComputable', () => {
  const at = (iso: string) => new Date(iso);

  it('computes a running week and the final run right after the close', () => {
    expect(isComputable(periodInfo('WEEK', at('2026-10-14T15:00:00Z')), at('2026-10-14T15:00:00Z'))).toBe(true);
    const friday = at('2026-10-16T20:05:00Z');
    expect(isComputable(periodInfo('WEEK', friday), friday)).toBe(true);
  });

  it('freezes a finished week over the weekend and before Monday open', () => {
    const saturday = at('2026-10-17T15:00:00Z');
    expect(isComputable(periodInfo('WEEK', saturday), saturday)).toBe(false);
    const mondayEarly = at('2026-10-19T12:00:00Z');
    expect(isComputable(periodInfo('WEEK', mondayEarly), mondayEarly)).toBe(false);
  });

  it('does not compute a month before its first session', () => {
    const sunday = at('2026-11-01T15:00:00Z');
    expect(isComputable(periodInfo('MONTH', sunday), sunday)).toBe(false);
  });
});
