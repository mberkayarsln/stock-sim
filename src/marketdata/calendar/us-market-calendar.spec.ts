import { UsMarketCalendar } from './us-market-calendar';

describe('UsMarketCalendar', () => {
  const cal = new UsMarketCalendar();

  it('open at 09:30 ET on a weekday', () => {
    expect(cal.isOpen(new Date('2026-09-16T13:30:00Z'))).toBe(true);
  });

  it('open mid-session', () => {
    expect(cal.isOpen(new Date('2026-09-16T18:00:00Z'))).toBe(true);
  });

  it('closed before open', () => {
    expect(cal.isOpen(new Date('2026-09-16T12:00:00Z'))).toBe(false);
  });

  it('closed exactly at 16:00 ET', () => {
    expect(cal.isOpen(new Date('2026-09-16T20:00:00Z'))).toBe(false);
  });

  it('closed on weekend', () => {
    expect(cal.isOpen(new Date('2026-09-19T18:00:00Z'))).toBe(false);
  });

  it('marks weekdays as session days', () => {
    expect(cal.isSessionDay(new Date('2026-09-16T18:00:00Z'))).toBe(true);
  });

  it('weekend is not a session day', () => {
    expect(cal.isSessionDay(new Date('2026-09-19T18:00:00Z'))).toBe(false);
  });
});
