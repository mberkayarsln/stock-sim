import { currentLanguage } from '@/i18n';

interface NameParts {
  firstName: string | null;
  lastName: string | null;
}

export interface DisplayName {
  full: string;
  first: string;
  initials: string;
}

export function displayName(profile: NameParts | undefined, fallback: string): DisplayName {
  const first = profile?.firstName?.trim() ?? '';
  const last = profile?.lastName?.trim() ?? '';
  const full = [first, last].filter(Boolean).join(' ');
  const letters = first || last ? `${first.charAt(0)}${last.charAt(0)}` : fallback.charAt(0);
  return {
    full: full || fallback,
    first: first || full || fallback,
    initials: letters.toLocaleUpperCase(currentLanguage()),
  };
}
