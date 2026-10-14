import { Alert } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from './auth-provider';
import { supabase } from './supabase';
import { queryClient } from '@/api/query-client';
import { i18n } from '@/i18n';

export function useIsGuest(): boolean {
  const { session } = useAuth();
  return session?.user.is_anonymous === true;
}

export async function continueAsGuest(): Promise<void> {
  const { error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
}

export async function finishUpgrade(): Promise<void> {
  await supabase.auth.refreshSession();
  await queryClient.invalidateQueries();
}

export function useRequireAccount(): (action: () => void) => void {
  const guest = useIsGuest();
  return (action) => {
    if (!guest) {
      action();
      return;
    }
    Alert.alert(i18n.t('guest.requiredTitle'), i18n.t('guest.requiredBody'), [
      { text: i18n.t('common.cancel'), style: 'cancel' },
      { text: i18n.t('guest.createAccount'), onPress: () => router.push('/(app)/create-account') },
    ]);
  };
}
