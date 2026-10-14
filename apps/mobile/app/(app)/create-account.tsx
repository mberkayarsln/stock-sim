import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { AppleLogo } from '@/components/apple-logo';
import { Illustration } from '@/illustrations/themed-svg';
import { useToast } from '@/components/toast';
import { isIdentityTaken, signInWithApple, signInWithProvider } from '@/auth/oauth';
import { authErrorMessage } from '@/auth/auth-errors';
import { finishUpgrade } from '@/auth/guest';

type Provider = 'apple' | 'google';

export default function CreateAccountScreen() {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [busy, setBusy] = useState<Provider | null>(null);

  async function link(provider: Provider) {
    if (busy) return;
    setBusy(provider);
    try {
      const linked = provider === 'apple' && Platform.OS === 'ios' ? await signInWithApple(true) : await signInWithProvider(provider, true);
      if (!linked) return;
      await finishUpgrade();
      toast.show(t('guest.upgraded'));
      router.back();
    } catch (e) {
      if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return;
      toast.show(isIdentityTaken(e) ? t('guest.identityTaken') : authErrorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.nav}>
        <Pressable onPress={() => router.back()} hitSlop={6} style={styles.back}>
          <AppText variant="emphasis" color="brandText">{t('auth.backLink')}</AppText>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 32 }]}>
        <Illustration name="welcome" style={styles.art} />
        <View style={{ gap: 8 }}>
          <AppText variant="title">{t('guest.createTitle')}</AppText>
          <AppText variant="body" color="muted" style={{ lineHeight: 22 }}>{t('guest.createBody')}</AppText>
        </View>
        <View style={{ gap: 10 }}>
          <Pressable style={[styles.btn, { backgroundColor: c.text }]} onPress={() => link('apple')} disabled={!!busy}>
            {busy === 'apple' ? (
              <ActivityIndicator color={c.bg} />
            ) : (
              <>
                <View style={styles.appleMark}>
                  <AppleLogo size={18} color={c.bg} />
                </View>
                <AppText variant="emphasis" style={{ color: c.bg }}>{t('guest.withApple')}</AppText>
              </>
            )}
          </Pressable>
          <Pressable style={[styles.btn, styles.outline, { borderColor: c.border }]} onPress={() => link('google')} disabled={!!busy}>
            {busy === 'google' ? <ActivityIndicator /> : <AppText variant="emphasis">{t('guest.withGoogle')}</AppText>}
          </Pressable>
        </View>
        <AppText variant="caption" color="muted" style={{ lineHeight: 18 }}>{t('guest.createNote')}</AppText>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  back: { height: 44, paddingHorizontal: 12, justifyContent: 'center' },
  body: { paddingHorizontal: 24, gap: 24 },
  art: { width: 200, alignSelf: 'center' },
  btn: { height: 52, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  appleMark: { marginRight: 8, marginTop: -2 },
  outline: { borderWidth: 1, backgroundColor: 'transparent' },
});
