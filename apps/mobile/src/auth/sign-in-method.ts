import type { Session } from '@supabase/supabase-js';

export function hasAppleIdentity(session: Session | null): boolean {
  if (!session) return false;
  const providers = (session.user.app_metadata?.providers as string[] | undefined) ?? [];
  return providers.includes('apple') || (session.user.identities ?? []).some((i) => i.provider === 'apple');
}
