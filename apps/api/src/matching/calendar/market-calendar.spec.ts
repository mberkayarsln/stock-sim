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
});
