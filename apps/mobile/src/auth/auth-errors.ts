import { i18n } from '@/i18n';

const CODE_KEYS: Record<string, string> = {
  invalid_credentials: 'authError.invalidCredentials',
  email_not_confirmed: 'authError.emailNotConfirmed',
  user_already_exists: 'authError.userExists',
  email_exists: 'authError.userExists',
  weak_password: 'authError.weakPassword',
  same_password: 'authError.samePassword',
  reauthentication_needed: 'authError.reauthNeeded',
  email_address_invalid: 'authError.invalidEmail',
  validation_failed: 'authError.invalidEmail',
  over_email_send_rate_limit: 'authError.rateLimit',
  over_request_rate_limit: 'authError.rateLimit',
  over_sms_send_rate_limit: 'authError.rateLimit',
};

export function authErrorMessage(error: unknown): string {
  const { code, name, status } = (error ?? {}) as { code?: string; name?: string; status?: number };
  const key = code ? CODE_KEYS[code] : undefined;
  if (key) return i18n.t(key as never);
  if (status !== undefined && status >= 500) return i18n.t('authError.server');
  if (name === 'AuthRetryableFetchError') return i18n.t('authError.network');
  return i18n.t('authError.generic');
}
