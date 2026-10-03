import type { Session } from '@supabase/supabase-js';

export interface SignInMethod {
  password: boolean;
  provider: string;
}

function sessionMethods(token: string): string[] | null {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(part.padEnd(Math.ceil(part.length / 4) * 4, '='))) as { amr?: { method?: string }[] };
    return payload.amr?.map((a) => a.method ?? '') ?? null;
  } catch {
    return null;
  }
}

function latestSocialProvider(session: Session): string | undefined {
  const identities = (session.user.identities ?? []).filter((i) => i.provider !== 'email');
  identities.sort((a, b) => (b.last_sign_in_at ?? '').localeCompare(a.last_sign_in_at ?? ''));
  return identities[0]?.provider;
}

export function hasAppleIdentity(session: Session | null): boolean {
  if (!session) return false;
  const providers = (session.user.app_metadata?.providers as string[] | undefined) ?? [];
  return providers.includes('apple') || (session.user.identities ?? []).some((i) => i.provider === 'apple');
}

export function signInMethod(session: Session | null): SignInMethod {
  if (!session) return { password: true, provider: 'email' };
  const methods = sessionMethods(session.access_token);
  const social = latestSocialProvider(session) ?? (session.user.app_metadata?.provider as string | undefined);
  if (methods?.includes('password')) return { password: true, provider: 'email' };
  if (methods && methods.length > 0) return { password: false, provider: social ?? 'email' };
  const provider = (session.user.app_metadata?.provider as string | undefined) ?? 'email';
  return { password: provider === 'email', provider };
}
