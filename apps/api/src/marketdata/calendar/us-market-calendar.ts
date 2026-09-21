import { Injectable } from '@nestjs/common';
import { MarketCalendar } from './market-calendar.interface';

const OPEN_MINUTES = 9 * 60 + 30;
const CLOSE_MINUTES = 16 * 60;

interface WallClock {
  weekday: number;
  minutes: number;
}

@Injectable()
export class UsMarketCalendar implements MarketCalendar {
  readonly timezone = 'America/New_York';

  isSessionDay(at: Date): boolean {
    const { weekday } = this.wallClock(at);
    return weekday >= 1 && weekday <= 5;
  }

  isOpen(at: Date): boolean {
    const { weekday, minutes } = this.wallClock(at);
    if (weekday < 1 || weekday > 5) {
      return false;
    }
    return minutes >= OPEN_MINUTES && minutes < CLOSE_MINUTES;
  }

  private wallClock(at: Date): WallClock {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: this.timezone,
      hour12: false,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).formatToParts(at);

    let hour = 0;
    let minute = 0;
    let weekdayLabel = '';
    for (const p of parts) {
      if (p.type === 'hour') {
        hour = p.value === '24' ? 0 : parseInt(p.value, 10);
      } else if (p.type === 'minute') {
        minute = parseInt(p.value, 10);
      } else if (p.type === 'weekday') {
        weekdayLabel = p.value;
      }
    }

    const map: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };

    return { weekday: map[weekdayLabel], minutes: hour * 60 + minute };
  }
}
