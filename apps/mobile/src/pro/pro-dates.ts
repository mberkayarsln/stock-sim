import { localeTag } from '@/i18n';

export function proDate(iso: string | null, withYear = false): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString(localeTag(), { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) });
}
