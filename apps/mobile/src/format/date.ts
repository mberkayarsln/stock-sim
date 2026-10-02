import { currentLanguage } from '@/i18n';

const pad = (n: number) => String(n).padStart(2, '0');

export function shortTime(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function shortDate(d: Date): string {
  return currentLanguage() === 'tr'
    ? `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`
    : `${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;
}

export function shortDateTime(d: Date): string {
  return `${shortDate(d)} ${shortTime(d)}`;
}
