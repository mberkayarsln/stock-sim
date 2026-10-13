import { MarketCalendar } from './market-calendar';

describe('MarketCalendar (US)', () => {
  const calendar = new MarketCalendar();

  it('is open on a weekday during regular hours (ET)', () => {
    expect(calendar.isOpen(new Date('2026-09-28T14:00:00Z'))).toBe(true);
  });

  it('is closed before the open', () => {
    expect(calendar.isOpen(new Date('2026-09-28T12:00:00Z'))).toBe(false);
  });

  it('is closed after the close', () => {
    expect(calendar.isOpen(new Date('2026-09-28T20:30:00Z'))).toBe(false);
  });

  it('is closed on weekends', () => {
    expect(calendar.isOpen(new Date('2026-09-26T14:00:00Z'))).toBe(false);
  });

  it('finds the same-day open before the session', () => {
    expect(calendar.nextOpen(new Date('2026-09-28T12:00:00Z')).toISOString()).toBe('2026-09-28T13:30:00.000Z');
  });

  it('finds the next weekday open after the close and over the weekend', () => {
    expect(calendar.nextOpen(new Date('2026-09-28T20:30:00Z')).toISOString()).toBe('2026-09-29T13:30:00.000Z');
    expect(calendar.nextOpen(new Date('2026-10-02T21:00:00Z')).toISOString()).toBe('2026-10-05T13:30:00.000Z');
    expect(calendar.nextOpen(new Date('2026-09-26T14:00:00Z')).toISOString()).toBe('2026-09-28T13:30:00.000Z');
  });

  it('follows daylight saving in the next open', () => {
    expect(calendar.nextOpen(new Date('2026-11-01T12:00:00Z')).toISOString()).toBe('2026-11-02T14:30:00.000Z');
  });

  it('points to the next session while the market is open', () => {
    expect(calendar.nextOpen(new Date('2026-09-28T14:00:00Z')).toISOString()).toBe('2026-09-29T13:30:00.000Z');
  });
});
