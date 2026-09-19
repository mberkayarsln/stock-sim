export interface MarketCalendar {
  readonly timezone: string;
  isSessionDay(at: Date): boolean;
  isOpen(at: Date): boolean;
}

export const MARKET_CALENDAR = Symbol('MARKET_CALENDAR');
