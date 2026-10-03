import { useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleProp, StyleSheet, TextInput, View, ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '@/auth/supabase';
import { signInWithApple, signInWithProvider } from '@/auth/oauth';
import { authErrorMessage } from '@/auth/auth-errors';
import { AppleLogo } from '@/components/apple-logo';
import { isStrongPassword, isValidEmail, nameError, passwordRules } from '@/auth/validation';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { useToast } from '@/components/toast';
import { useTranslation } from 'react-i18next';

export default function SignUp() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { t } = useTranslation();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const lastNameRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [agree, setAgree] = useState(false);
  const [loading, setLoading] = useState(false);

  const checks = passwordRules(password);
  const rules = [
    { label: t('auth.ruleLength'), ok: checks.length },
    { label: t('auth.ruleDigit'), ok: checks.digit },
    { label: t('auth.ruleUpper'), ok: checks.upper },
  ];
  const [touched, setTouched] = useState({ firstName: false, lastName: false, email: false, password: false });
  const [submitted, setSubmitted] = useState(false);
  const nameMessage = (code: ReturnType<typeof nameError>) =>
    code === 'required' ? t('validation.required') : code === 'invalid' ? t('validation.nameInvalid') : code === 'tooLong' ? t('validation.nameTooLong') : null;
  const touch = (field: keyof typeof touched) => () => setTouched((v) => ({ ...v, [field]: true }));

  const errors = {
    firstName: nameMessage(nameError(firstName)),
    lastName: nameMessage(nameError(lastName)),
    email: !email.trim() ? t('validation.emailRequired') : !isValidEmail(email) ? t('validation.emailInvalid') : null,
    password: !password ? t('validation.passwordRequired') : !isStrongPassword(password) ? t('validation.passwordWeak') : null,
    agree: agree ? null : t('validation.agreeRequired'),
  };
  const visible = (field: keyof typeof touched) => ((touched[field] || submitted) && errors[field]) || null;
  const agreeError = submitted ? errors.agree : null;

  const clean = (name: string) => name.trim().replace(/\s+/g, ' ');

  async function signUp() {
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return;
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          given_name: clean(firstName),
          family_name: clean(lastName),
          full_name: `${clean(firstName)} ${clean(lastName)}`,
        },
      },
    });
    setLoading(false);
    if (error) {
      toast.show(authErrorMessage(error));
      return;
    }
    if (!data.session) {
      router.replace({ pathname: '/(auth)/verify-email', params: { email: email.trim() } });
    }
  }

  async function apple() {
    if (Platform.OS !== 'ios') {
      try { await signInWithProvider('apple'); } catch (e) { toast.show(authErrorMessage(e)); }
      return;
    }
    try {
      await signInWithApple();
    } catch (e) {
      if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return;
      toast.show(authErrorMessage(e));
    }
  }

  async function google() {
    try { await signInWithProvider('google'); } catch (e) { toast.show(authErrorMessage(e)); }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.nav}>
        <Pressable onPress={() => router.back()} hitSlop={6} style={styles.back}>
          <AppText variant="emphasis" color="brandText">{t('auth.backLink')}</AppText>
        </Pressable>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: insets.bottom + 32, gap: 20, flexGrow: 1 }}
      >
        <View style={{ gap: 8 }}>
          <AppText style={styles.title}>{t('auth.createAccount')}</AppText>
          <AppText variant="body" color="muted">{t('auth.createSubtitle')}</AppText>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable style={[styles.oauth, { backgroundColor: c.text }]} onPress={apple}>
            <View style={styles.appleMark}>
              <AppleLogo size={16} color={c.bg} />
            </View>
            <AppText variant="bodyMedium" style={{ fontWeight: '600', color: c.bg }}>Apple</AppText>
          </Pressable>
          <Pressable style={[styles.oauth, styles.outline, { borderColor: c.border }]} onPress={google}>
            <AppText variant="bodyMedium" style={{ fontWeight: '700' }}>G</AppText>
            <AppText variant="bodyMedium" style={{ fontWeight: '600' }}> Google</AppText>
          </Pressable>
        </View>

        <View style={styles.divider}>
          <View style={[styles.line, { backgroundColor: c.border }]} />
          <AppText variant="caption" color="muted">{t('auth.orEmail')}</AppText>
          <View style={[styles.line, { backgroundColor: c.border }]} />
        </View>

        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Labeled label={t('auth.firstName')} error={visible('firstName')} style={{ flex: 1 }}>
              <TextInput value={firstName} onChangeText={setFirstName} placeholderTextColor={c.muted}
                autoComplete="given-name" textContentType="givenName" returnKeyType="next" submitBehavior="submit"
                onSubmitEditing={() => lastNameRef.current?.focus()} onBlur={touch('firstName')}
                style={[styles.input, { borderColor: visible('firstName') ? c.down : c.border, backgroundColor: c.surface, color: c.text }]} />
            </Labeled>
            <Labeled label={t('auth.lastName')} error={visible('lastName')} style={{ flex: 1 }}>
              <TextInput ref={lastNameRef} value={lastName} onChangeText={setLastName} placeholderTextColor={c.muted}
                autoComplete="family-name" textContentType="familyName" returnKeyType="next" submitBehavior="submit"
                onSubmitEditing={() => emailRef.current?.focus()} onBlur={touch('lastName')}
                style={[styles.input, { borderColor: visible('lastName') ? c.down : c.border, backgroundColor: c.surface, color: c.text }]} />
            </Labeled>
          </View>
          <Labeled label={t('auth.email')} error={visible('email')}>
            <TextInput ref={emailRef} value={email} onChangeText={setEmail} placeholder={t('auth.emailPlaceholder')} placeholderTextColor={c.muted}
              keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress"
              returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => passwordRef.current?.focus()} onBlur={touch('email')}
              style={[styles.input, { borderColor: visible('email') ? c.down : c.border, backgroundColor: c.surface, color: c.text }]} />
          </Labeled>
          <Labeled label={t('auth.password')} error={visible('password')}>
            <View style={[styles.pwWrap, { borderColor: visible('password') ? c.down : c.border, backgroundColor: c.surface }]}>
              <TextInput ref={passwordRef} value={password} onChangeText={setPassword} onBlur={touch('password')} placeholder={t('auth.passwordCreate')} placeholderTextColor={c.muted}
                secureTextEntry={!showPw} autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" returnKeyType="done"
                style={[styles.pwInput, { color: c.text }]} />
              <Pressable onPress={() => setShowPw((s) => !s)} style={styles.pwToggle} hitSlop={6}>
                <AppText variant="bodyMedium" color="brandText">{showPw ? t('common.hide') : t('common.show')}</AppText>
              </Pressable>
            </View>
            <View style={styles.rules}>
              {rules.map((r) => (
                <View key={r.label} style={styles.rule}>
                  <AppText variant="caption" style={{ width: 12, textAlign: 'center', color: r.ok ? c.brandText : visible('password') ? c.down : c.muted }}>
                    {r.ok ? '✓' : '·'}
                  </AppText>
                  <AppText variant="caption" style={{ color: r.ok ? c.brandText : visible('password') ? c.down : c.muted, fontWeight: r.ok ? '500' : '400' }}>
                    {r.label}
                  </AppText>
                </View>
              ))}
            </View>
          </Labeled>
        </View>

        <Pressable style={styles.agreeRow} onPress={() => setAgree((v) => !v)}>
          <View style={[styles.checkbox, { borderColor: agree ? c.brand : agreeError ? c.down : c.border, backgroundColor: agree ? c.brandSubtle : c.surface }]}>
            {agree ? <AppText variant="caption" color="brandText" style={{ fontWeight: '700' }}>✓</AppText> : null}
          </View>
          <AppText variant="caption" color="muted" style={{ flex: 1, lineHeight: 19 }}>
            {t('auth.agreePrefix')}
            <AppText variant="caption" color="brandText" style={{ fontWeight: '500' }} onPress={() => router.push({ pathname: '/legal', params: { tab: 'terms' } })} suppressHighlighting>{t('auth.agreeTerms')}</AppText>
            {t('auth.agreeAnd')}
            <AppText variant="caption" color="brandText" style={{ fontWeight: '500' }} onPress={() => router.push({ pathname: '/legal', params: { tab: 'privacy' } })} suppressHighlighting>{t('auth.agreePrivacy')}</AppText>
            {t('auth.agreeSuffix')}
          </AppText>
        </Pressable>

        {agreeError ? <AppText variant="caption" style={{ color: c.down, marginTop: -12 }}>{agreeError}</AppText> : null}

        <Pressable style={[styles.submit, { backgroundColor: c.brand }]} disabled={loading} onPress={signUp}>
          {loading ? <ActivityIndicator color="#FFFFFF" /> : <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{t('auth.createAccount')}</AppText>}
        </Pressable>

        <View style={{ flex: 1 }} />
        <Pressable onPress={() => router.back()} style={{ alignItems: 'center' }}>
          <AppText variant="body" color="muted">
            {t('auth.haveAccount')}<AppText color="brandText" style={{ fontWeight: '500' }}>{t('auth.signIn')}</AppText>
          </AppText>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Labeled({ label, error, children, style }: { label: string; error?: string | null; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return (
    <View style={[{ gap: 6 }, style]}>
      <AppText variant="caption" color="muted">{label}</AppText>
      {children}
      {error ? <AppText variant="caption" style={{ color: theme.colors.down }}>{error}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  back: { height: 44, paddingHorizontal: 12, justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '600', letterSpacing: -0.56, lineHeight: 32 },
  appleMark: { marginRight: 6, marginTop: -2 },
  oauth: { flex: 1, height: 48, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  outline: { borderWidth: 1, backgroundColor: 'transparent' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  line: { flex: 1, height: 1 },
  input: { height: 48, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, fontSize: 15 },
  pwWrap: { flexDirection: 'row', alignItems: 'center', height: 48, paddingLeft: 14, paddingRight: 6, borderRadius: 12, borderWidth: 1 },
  pwInput: { flex: 1, minWidth: 0, fontSize: 15 },
  pwToggle: { height: 36, paddingHorizontal: 10, justifyContent: 'center', borderRadius: 8 },
  rules: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, paddingTop: 4 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  agreeRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  submit: { height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
