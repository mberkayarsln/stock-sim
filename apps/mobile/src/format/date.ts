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

export const MONTHS = {
  tr: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

export type ScrubDateMode = 'time' | 'dateTime' | 'date';

export function scrubDateFormatter(mode: ScrubDateMode, language: 'tr' | 'en') {
  const months = MONTHS[language];
  return ({ value }: { value: number; formatted: string }): string => {
    'worklet';
    if (!value || value < 0) return '';
    const d = new Date(value);
    const two = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    const time = `${two(d.getHours())}:${two(d.getMinutes())}`;
    const day = language === 'tr' ? `${d.getDate()} ${months[d.getMonth()]}` : `${months[d.getMonth()]} ${d.getDate()}`;
    if (mode === 'time') return time;
    if (mode === 'dateTime') return `${day}, ${time}`;
    return language === 'tr' ? `${day} ${d.getFullYear()}` : `${day}, ${d.getFullYear()}`;
  };
}
