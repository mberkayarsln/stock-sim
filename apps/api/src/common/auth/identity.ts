import { AuthenticatedUser } from './authenticated-user';

export interface SupabaseUserMetadata {
  name?: string;
  full_name?: string;
  given_name?: string;
  family_name?: string;
}

export function identityFromClaims(sub: string, email: string | null, meta: SupabaseUserMetadata = {}, guest = false): AuthenticatedUser {
  let firstName = meta.given_name?.trim() || undefined;
  let lastName = meta.family_name?.trim() || undefined;
  const fullName = (meta.full_name ?? meta.name)?.trim();
  if (!firstName && fullName) {
    const parts = fullName.split(/\s+/);
    firstName = parts.length > 1 ? parts.slice(0, -1).join(' ') : parts[0];
    lastName = parts.length > 1 ? parts[parts.length - 1] : undefined;
  }
  return { supabaseId: sub, email, guest, firstName, lastName };
}
