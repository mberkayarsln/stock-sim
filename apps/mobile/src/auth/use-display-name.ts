import { useProfile } from '@/api/hooks';
import { DisplayName, displayName } from '@/format/name';
import { useAuth } from './auth-provider';

interface NameParts {
  firstName: string | null;
  lastName: string | null;
}

function namesFromMetadata(meta: Record<string, unknown> | undefined): NameParts | undefined {
  const text = (key: string) => (typeof meta?.[key] === 'string' ? (meta[key] as string).trim() : '');
  const given = text('given_name');
  if (given) return { firstName: given, lastName: text('family_name') || null };
  const full = text('full_name') || text('name');
  if (!full) return undefined;
  const parts = full.split(/\s+/);
  return parts.length > 1
    ? { firstName: parts.slice(0, -1).join(' '), lastName: parts[parts.length - 1] }
    : { firstName: parts[0], lastName: null };
}

export function useDisplayName(fallback: string): DisplayName & { loading: boolean } {
  const { session } = useAuth();
  const profile = useProfile();
  const fromProfile = profile.data?.firstName || profile.data?.lastName ? profile.data : undefined;
  const source = fromProfile ?? namesFromMetadata(session?.user.user_metadata);
  return { ...displayName(source, fallback), loading: !source && profile.isLoading };
}
