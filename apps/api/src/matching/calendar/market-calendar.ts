import { Injectable } from '@nestjs/common';

const OPEN_MINUTES = 9 * 60 + 30;
const CLOSE_MINUTES = 16 * 60;
const WEEKEND = new Set(['Sat', 'Sun']);

@Injectable()
export class MarketCalendar {
  isOpen(at: Date): boolean {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(at);

    const weekday = parts.find((p) => p.type === 'weekday')?.value ?? '';
    const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
    const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');

    if (WEEKEND.has(weekday)) {
      return false;
    }
    const minutes = (hour % 24) * 60 + minute;
    return minutes >= OPEN_MINUTES && minutes < CLOSE_MINUTES;
  }
}
