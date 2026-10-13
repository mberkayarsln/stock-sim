import { Injectable } from '@nestjs/common';

const OPEN_MINUTES = 9 * 60 + 30;
const CLOSE_MINUTES = 16 * 60;
const WEEKEND = new Set(['Sat', 'Sun']);
const ET = 'America/New_York';

const PARTS_FORMAT = new Intl.DateTimeFormat('en-US', {
  timeZone: ET,
  weekday: 'short',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

interface Wall {
  weekday: string;
  year: number;
  month: number;
  day: number;
  minutes: number;
}

function wallOf(at: Date): Wall {
  const p = Object.fromEntries(PARTS_FORMAT.formatToParts(at).map((x) => [x.type, x.value]));
  return {
    weekday: p.weekday,
    year: Number(p.year),
    month: Number(p.month),
    day: Number(p.day),
    minutes: (Number(p.hour) % 24) * 60 + Number(p.minute),
  };
}

function wallTime(year: number, month: number, day: number, minutes: number): Date {
  const target = Date.UTC(year, month - 1, day, 0, minutes);
  let guess = target + 5 * 3_600_000;
  for (let i = 0; i < 3; i++) {
    const w = wallOf(new Date(guess));
    guess += target - Date.UTC(w.year, w.month - 1, w.day, 0, w.minutes);
  }
  return new Date(guess);
}

@Injectable()
export class MarketCalendar {
  isOpen(at: Date): boolean {
    const wall = wallOf(at);
    if (WEEKEND.has(wall.weekday)) {
      return false;
    }
    return wall.minutes >= OPEN_MINUTES && wall.minutes < CLOSE_MINUTES;
  }

  nextOpen(at: Date): Date {
    for (let offset = 0; offset < 8; offset++) {
      const wall = wallOf(new Date(at.getTime() + offset * 86_400_000));
      if (WEEKEND.has(wall.weekday)) continue;
      const open = wallTime(wall.year, wall.month, wall.day, OPEN_MINUTES);
      if (open > at) return open;
    }
    throw new Error('No market open found within a week');
  }
}
