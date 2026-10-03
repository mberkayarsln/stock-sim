import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/auth/supabase';
import { authErrorMessage } from '@/auth/auth-errors';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { useToast } from '@/components/toast';
import { CODE_LENGTH, CodeInput } from '@/components/code-input';
import { MailIcon } from '@/components/mail-icon';
import { PrimaryButton } from '@/components/primary-button';
import { useFocusAfterTransition } from '@/hooks/use-focus-after-transition';

const RESEND_LABEL_MS = 3000;

export default function VerifyEmail() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { t } = useTranslation();
  const { email = '' } = useLocalSearchParams<{ email?: string }>();

  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resent, setResent] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const codeRef = useRef<{ focus: () => void }>(null);
  useFocusAfterTransition(codeRef);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function verify() {
    if (code.length !== CODE_LENGTH || loading) return;
    setLoading(true);
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' });
    setLoading(false);
    if (error) {
      if (error.code === 'otp_expired' || error.status === 403) setCodeError(true);
      else toast.show(authErrorMessage(error));
    }
  }

  async function resend() {
    if (loading) return;
    const { error } = await supabase.auth.resend({ type: 'signup', email });
    if (error) {
      toast.show(authErrorMessage(error));
      return;
    }
    setResent(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setResent(false), RESEND_LABEL_MS);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.nav}>
        <Pressable onPress={() => router.back()} hitSlop={6} style={styles.back}>
          <AppText variant="emphasis" color="brandText">{t('auth.backLink')}</AppText>
        </Pressable>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 32 }]}>
        <MailIcon />
        <View style={{ gap: 8 }}>
          <AppText style={styles.title}>{t('verify.title')}</AppText>
          <AppText variant="body" color="muted" style={{ lineHeight: 22 }}>
            {t('verify.subtitlePrefix')}
            <AppText variant="body" style={{ fontWeight: '600' }}>{email}</AppText>
            {t('verify.subtitleSuffix')}
          </AppText>
        </View>
        <View style={{ gap: 6 }}>
          <CodeInput
            ref={codeRef}
            autoFocus={false}
            value={code}
            onChange={(v) => {
              setCode(v);
              setCodeError(false);
            }}
            error={codeError}
            disabled={loading}
            onSubmit={verify}
          />
          {codeError ? <AppText variant="caption" style={{ color: c.down }}>{t('verify.invalid')}</AppText> : null}
        </View>
        <PrimaryButton label={t('verify.submit')} loadingLabel={t('verify.verifying')} onPress={verify} disabled={code.length !== CODE_LENGTH} loading={loading} />
        <AppText variant="body" color="muted" style={styles.footer}>
          {t('verify.notReceived')}
          <AppText variant="body" color="brandText" style={{ fontWeight: '500' }} onPress={resend} suppressHighlighting>
            {resent ? t('verify.resent') : t('verify.resend')}
          </AppText>
        </AppText>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  nav: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  back: { height: 44, paddingHorizontal: 12, justifyContent: 'center' },
  body: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 8, gap: 24 },
  title: { fontSize: 28, fontWeight: '600', letterSpacing: -0.56, lineHeight: 32 },
  footer: { marginTop: 'auto', textAlign: 'center' },
});
