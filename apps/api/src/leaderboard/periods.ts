import { LeaderboardPeriod } from '@prisma/client';

const ET = 'America/New_York';
const OPEN = { hour: 9, minute: 30 };
const CLOSE = { hour: 16, minute: 0 };

const DAY_FORMAT = new Intl.DateTimeFormat('en-CA', { timeZone: ET, year: 'numeric', month: '2-digit', day: '2-digit' });
const WALL_FORMAT = new Intl.DateTimeFormat('en-US', {
  timeZone: ET,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export interface PeriodInfo {
  period: LeaderboardPeriod;
  key: string;
  startDay: string;
  startsAt: Date;
  endsAt: Date;
  nextStartsAt: Date;
}

export function etDay(at: Date): string {
  return DAY_FORMAT.format(at);
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function weekdayIndex(day: string): number {
  return (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
}

function wallOf(at: Date): number {
  const p = Object.fromEntries(WALL_FORMAT.formatToParts(at).map((x) => [x.type, x.value]));
  return Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour) % 24, Number(p.minute));
}

export function etTime(day: string, hour: number, minute: number): Date {
  const [y, m, d] = day.split('-').map(Number);
  const target = Date.UTC(y, m - 1, d, hour, minute);
  let guess = target + 5 * 3_600_000;
  for (let i = 0; i < 3; i++) {
    guess += target - wallOf(new Date(guess));
  }
  return new Date(guess);
}

function firstWeekdayFrom(day: string): string {
  let cursor = day;
  while (weekdayIndex(cursor) > 4) cursor = addDays(cursor, 1);
  return cursor;
}

function lastWeekdayBefore(dayExclusive: string): string {
  let cursor = addDays(dayExclusive, -1);
  while (weekdayIndex(cursor) > 4) cursor = addDays(cursor, -1);
  return cursor;
}

export function weekStartDay(now: Date): string {
  const today = etDay(now);
  return addDays(today, -weekdayIndex(today));
}

export function monthStartDay(now: Date): string {
  return `${etDay(now).slice(0, 7)}-01`;
}

function isoWeekKey(monday: string): string {
  const thursday = addDays(monday, 3);
  const year = Number(thursday.slice(0, 4));
  const dayOfYear = (Date.parse(`${thursday}T00:00:00Z`) - Date.UTC(year, 0, 1)) / 86_400_000;
  return `${year}-W${String(Math.floor(dayOfYear / 7) + 1).padStart(2, '0')}`;
}

function weekInfo(now: Date): PeriodInfo {
  const today = etDay(now);
  let monday = addDays(today, -weekdayIndex(today));
  if (now < etTime(monday, OPEN.hour, OPEN.minute)) monday = addDays(monday, -7);
  const nextMonday = addDays(monday, 7);
  return {
    period: 'WEEK',
    key: isoWeekKey(monday),
    startDay: monday,
    startsAt: etTime(monday, OPEN.hour, OPEN.minute),
    endsAt: etTime(addDays(monday, 4), CLOSE.hour, CLOSE.minute),
    nextStartsAt: etTime(nextMonday, OPEN.hour, OPEN.minute),
  };
}

function calendarInfo(period: 'MONTH' | 'YEAR', now: Date): PeriodInfo {
  const today = etDay(now);
  const [y, m] = today.split('-').map(Number);
  const startDay = period === 'MONTH' ? `${today.slice(0, 7)}-01` : `${y}-01-01`;
  const nextStart =
    period === 'MONTH' ? (m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`) : `${y + 1}-01-01`;
  const firstTrading = firstWeekdayFrom(startDay);
  return {
    period,
    key: period === 'MONTH' ? today.slice(0, 7) : String(y),
    startDay,
    startsAt: etTime(firstTrading, OPEN.hour, OPEN.minute),
    endsAt: etTime(lastWeekdayBefore(nextStart), CLOSE.hour, CLOSE.minute),
    nextStartsAt: etTime(firstWeekdayFrom(nextStart), OPEN.hour, OPEN.minute),
  };
}

export const FINAL_GRACE_MS = 30 * 60_000;

export function isComputable(info: PeriodInfo, now: Date): boolean {
  return now >= info.startsAt && now.getTime() <= info.endsAt.getTime() + FINAL_GRACE_MS;
}

export function periodInfo(period: LeaderboardPeriod, now: Date): PeriodInfo {
  return period === 'WEEK' ? weekInfo(now) : calendarInfo(period, now);
}
