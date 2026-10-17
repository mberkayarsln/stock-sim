import { useState } from 'react';
import { Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/components/toast';
import { isIdentityTaken, signInWithApple, signInWithProvider } from './oauth';
import { authErrorMessage } from './auth-errors';
import { finishUpgrade } from './guest';

export type LinkProvider = 'apple' | 'google';

export function useLinkAccount(onLinked: () => void) {
  const { t } = useTranslation();
  const toast = useToast();
  const [busy, setBusy] = useState<LinkProvider | null>(null);

  async function link(provider: LinkProvider) {
    if (busy) return;
    setBusy(provider);
    try {
      const linked = provider === 'apple' && Platform.OS === 'ios' ? await signInWithApple(true) : await signInWithProvider(provider, true);
      if (!linked) return;
      await finishUpgrade();
      toast.show(t('guest.upgraded'));
      onLinked();
    } catch (e) {
      if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return;
      toast.show(isIdentityTaken(e) ? t('guest.identityTaken') : authErrorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  return { busy, link };
}
