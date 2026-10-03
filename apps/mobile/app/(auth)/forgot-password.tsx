import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/auth/supabase';
import { authErrorMessage } from '@/auth/auth-errors';
import { useRecoveryFlow } from '@/auth/recovery-flow';
import { isStrongPassword, isValidEmail, passwordRules } from '@/auth/validation';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { useToast } from '@/components/toast';
import { CODE_LENGTH, CodeInput } from '@/components/code-input';
import { PrimaryButton } from '@/components/primary-button';
import { useFocusAfterTransition } from '@/hooks/use-focus-after-transition';

const RESEND_LABEL_MS = 3000;

type Step = 'email' | 'code' | 'password';

export default function ForgotPassword() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ email?: string }>();
  const setRecovering = useRecoveryFlow((s) => s.setActive);

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState(params.email ?? '');
  const [sentTo, setSentTo] = useState('');
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resent, setResent] = useState(false);
  const resentTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const emailRef = useRef<TextInput>(null);
  useFocusAfterTransition(emailRef, !params.email);

  useEffect(
    () => () => {
      if (resentTimer.current) clearTimeout(resentTimer.current);
      setRecovering(false);
    },
    [setRecovering],
  );

  const checks = passwordRules(password);
  const rules = [
    { label: t('auth.ruleLength'), ok: checks.length },
    { label: t('auth.ruleDigit'), ok: checks.digit },
    { label: t('auth.ruleUpper'), ok: checks.upper },
  ];
  const mismatch = confirm.length > 0 && confirm !== password;
  const passwordValid = isStrongPassword(password) && password === confirm;

  async function send(address: string): Promise<boolean> {
    const { error } = await supabase.auth.resetPasswordForEmail(address);
    if (error) {
      toast.show(authErrorMessage(error));
      return false;
    }
    return true;
  }

  async function requestCode() {
    if (!isValidEmail(email) || loading) return;
    const address = email.trim();
    setLoading(true);
    const ok = await send(address);
    setLoading(false);
    if (!ok) return;
    setSentTo(address);
    setCode('');
    setCodeError(false);
    setStep('code');
  }

  async function resend() {
    if (loading || !(await send(sentTo))) return;
    setResent(true);
    if (resentTimer.current) clearTimeout(resentTimer.current);
    resentTimer.current = setTimeout(() => setResent(false), RESEND_LABEL_MS);
  }

  async function verifyCode() {
    if (code.length !== CODE_LENGTH || loading) return;
    setLoading(true);
    setRecovering(true);
    const { error } = await supabase.auth.verifyOtp({ email: sentTo, token: code, type: 'recovery' });
    setLoading(false);
    if (error) {
      setRecovering(false);
      if (error.code === 'otp_expired' || error.status === 403) setCodeError(true);
      else toast.show(authErrorMessage(error));
      return;
    }
    setStep('password');
  }

  async function savePassword() {
    if (!passwordValid || loading) return;
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      toast.show(authErrorMessage(error));
      return;
    }
    toast.show(t('security.updated'));
    setRecovering(false);
  }

  async function goBack() {
    if (step === 'email') {
      router.back();
    } else if (step === 'code') {
      setStep('email');
    } else {
      await supabase.auth.signOut({ scope: 'local' });
      setRecovering(false);
      router.back();
    }
  }

  const resendFooter = (
    <AppText variant="body" color="muted" style={styles.footer}>
      {t('forgot.notReceived')}
      <AppText variant="body" color="brandText" style={{ fontWeight: '500' }} onPress={resend} suppressHighlighting>
        {resent ? t('forgot.resent') : t('forgot.resend')}
      </AppText>
    </AppText>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.nav}>
        <Pressable onPress={goBack} hitSlop={6} style={styles.back}>
          <AppText variant="emphasis" color="brandText">{t('auth.backLink')}</AppText>
        </Pressable>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 32 }]}>
        {step === 'email' ? (
          <>
            <View style={{ gap: 8 }}>
              <AppText style={styles.title}>{t('forgot.title')}</AppText>
              <AppText variant="body" color="muted" style={{ lineHeight: 22 }}>{t('forgot.subtitle')}</AppText>
            </View>
            <View style={{ gap: 6 }}>
              <AppText variant="caption" color="muted">{t('auth.email')}</AppText>
              <TextInput
                ref={emailRef}
                value={email}
                onChangeText={setEmail}
                placeholder={t('auth.emailPlaceholder')}
                placeholderTextColor={c.muted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="send"
                onSubmitEditing={requestCode}
                style={[styles.input, { borderColor: c.border, backgroundColor: c.surface, color: c.text }]}
              />
            </View>
            <PrimaryButton label={t('forgot.send')} onPress={requestCode} disabled={!isValidEmail(email)} loading={loading} />
            <AppText variant="body" color="muted" style={styles.footer}>
              {t('forgot.remembered')}
              <AppText color="brandText" style={{ fontWeight: '500' }} onPress={() => router.back()} suppressHighlighting>
                {t('auth.signIn')}
              </AppText>
            </AppText>
          </>
        ) : step === 'code' ? (
          <>
            <View style={{ gap: 8 }}>
              <AppText style={styles.title}>{t('forgot.codeTitle')}</AppText>
              <AppText variant="body" color="muted" style={{ lineHeight: 22 }}>
                {t('forgot.codePrefix')}
                <AppText variant="body" style={{ fontWeight: '600' }}>{sentTo}</AppText>
                {t('forgot.codeSuffix')}
              </AppText>
            </View>
            <View style={{ gap: 6 }}>
              <CodeInput
                value={code}
                onChange={(v) => {
                  setCode(v);
                  setCodeError(false);
                }}
                error={codeError}
                disabled={loading}
                onSubmit={verifyCode}
              />
              {codeError ? <AppText variant="caption" style={{ color: c.down }}>{t('verify.invalid')}</AppText> : null}
            </View>
            <PrimaryButton label={t('forgot.continue')} loadingLabel={t('verify.verifying')} onPress={verifyCode} disabled={code.length !== CODE_LENGTH} loading={loading} />
            {resendFooter}
          </>
        ) : (
          <>
            <View style={{ gap: 8 }}>
              <AppText style={styles.title}>{t('forgot.passwordTitle')}</AppText>
              <AppText variant="body" color="muted" style={{ lineHeight: 22 }}>{t('forgot.passwordSubtitle')}</AppText>
            </View>
            <View style={{ gap: 12 }}>
              <View style={{ gap: 6 }}>
                <AppText variant="caption" color="muted">{t('security.newPassword')}</AppText>
                <View style={[styles.pwWrap, { borderColor: c.border, backgroundColor: c.surface }]}>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder={t('forgot.passwordPlaceholder')}
                    placeholderTextColor={c.muted}
                    secureTextEntry={!show}
                    autoCapitalize="none"
                    autoComplete="new-password"
                    textContentType="newPassword"
                    autoFocus
                    style={[styles.pwInput, { color: c.text }]}
                  />
                  <Pressable onPress={() => setShow((v) => !v)} style={styles.pwToggle} hitSlop={6}>
                    <AppText variant="bodyMedium" color="brandText">{show ? t('common.hide') : t('common.show')}</AppText>
                  </Pressable>
                </View>
              </View>
              <View style={{ gap: 6 }}>
                <AppText variant="caption" color="muted">{t('security.confirmPassword')}</AppText>
                <TextInput
                  value={confirm}
                  onChangeText={setConfirm}
                  placeholder={t('forgot.confirmPlaceholder')}
                  placeholderTextColor={c.muted}
                  secureTextEntry={!show}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  textContentType="newPassword"
                  style={[styles.input, { borderColor: mismatch ? c.down : c.border, borderWidth: mismatch ? 1.5 : 1, backgroundColor: c.surface, color: c.text }]}
                />
                {mismatch ? <AppText variant="caption" style={{ color: c.down }}>{t('security.mismatch')}</AppText> : null}
                <View style={styles.rules}>
                  {rules.map((r) => (
                    <AppText key={r.label} variant="caption" style={{ color: r.ok ? c.brandText : c.muted, fontWeight: r.ok ? '500' : '400' }}>
                      {r.ok ? '✓' : '·'} {r.label}
                    </AppText>
                  ))}
                </View>
              </View>
            </View>
            <PrimaryButton label={t('forgot.save')} onPress={savePassword} disabled={!passwordValid} loading={loading} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  nav: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  back: { height: 44, paddingHorizontal: 12, justifyContent: 'center' },
  body: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 8, gap: 24 },
  title: { fontSize: 28, fontWeight: '600', letterSpacing: -0.56, lineHeight: 32 },
  input: { height: 48, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, fontSize: 15 },
  pwWrap: { flexDirection: 'row', alignItems: 'center', height: 48, paddingLeft: 14, paddingRight: 6, borderRadius: 12, borderWidth: 1 },
  pwInput: { flex: 1, minWidth: 0, fontSize: 15 },
  pwToggle: { height: 36, paddingHorizontal: 10, justifyContent: 'center', borderRadius: 8 },
  rules: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 6, paddingTop: 4 },
  footer: { marginTop: 'auto', textAlign: 'center' },
});
