import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { supabase } from '@/auth/supabase';
import { signInWithApple, signInWithProvider, OAuthProvider } from '@/auth/oauth';
import { authErrorMessage } from '@/auth/auth-errors';
import { AppleLogo } from '@/components/apple-logo';
import { isValidEmail } from '@/auth/validation';
import { useTheme } from '@/theme/theme-provider';
import { continueAsGuest } from '@/auth/guest';
import { AppText } from '@/components/app-text';
import { useToast } from '@/components/toast';
import { useTranslation } from 'react-i18next';
import { useKeyboardAnchor } from '@/hooks/use-keyboard-anchor';

export default function SignIn() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { scrollRef, onAnchorLayout } = useKeyboardAnchor();
  const toast = useToast();
  const { t } = useTranslation();
  const c = theme.colors;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);

  async function guest() {
    if (guestLoading) return;
    setGuestLoading(true);
    try {
      await continueAsGuest();
    } catch (e) {
      toast.show(authErrorMessage(e));
    } finally {
      setGuestLoading(false);
    }
  }
  const passwordRef = useRef<TextInput>(null);
  const [touched, setTouched] = useState({ email: false, password: false });
  const [submitted, setSubmitted] = useState(false);

  const emailError = !email.trim() ? t('validation.emailRequired') : !isValidEmail(email) ? t('validation.emailInvalid') : null;
  const passwordError = !password ? t('validation.passwordRequired') : null;
  const showEmailError = (touched.email || submitted) && emailError;
  const showPasswordError = (touched.password || submitted) && passwordError;

  async function signIn() {
    setSubmitted(true);
    if (emailError || passwordError) return;
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (error?.code === 'email_not_confirmed') {
      router.push({ pathname: '/(auth)/verify-email', params: { email: email.trim() } });
      return;
    }
    if (error) toast.show(authErrorMessage(error));
  }

  async function oauth(provider: OAuthProvider) {
    try {
      await signInWithProvider(provider);
    } catch (e) {
      toast.show(authErrorMessage(e));
    }
  }

  async function apple() {
    if (Platform.OS !== 'ios') {
      return oauth('apple');
    }
    try {
      await signInWithApple();
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'ERR_REQUEST_CANCELED') {
        return;
      }
      toast.show(authErrorMessage(e));
    }
  }


  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView
        ref={scrollRef}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={[
          styles.container,
          { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32 },
        ]}
      >
        <View style={styles.logoRow}>
          <Image source={require('../../assets/images/icon.png')} style={styles.logo} />
          <AppText variant="emphasis">Stock Market Simulator</AppText>
        </View>

        <View style={{ gap: 8, marginTop: 16 }}>
          <AppText variant="display" style={{ lineHeight: 37 }}>
            {t('auth.headline')}
          </AppText>
          <AppText variant="body" color="muted">
            {t('auth.subtitle')}
          </AppText>
        </View>

        <View style={{ gap: 8 }}>
          <Pressable
            style={[styles.btn, { backgroundColor: c.text }]}
            onPress={apple}
          >
            <View style={styles.appleMark}>
              <AppleLogo size={18} color={c.bg} />
            </View>
            <AppText variant="emphasis" style={{ color: c.bg }}>{t('auth.continueApple')}</AppText>
          </Pressable>
          <Pressable
            style={[styles.btn, styles.outline, { borderColor: c.border }]}
            onPress={() => oauth('google')}
          >
            <AppText variant="emphasis" style={{ fontWeight: '700' }}>G</AppText>
            <AppText variant="emphasis">{t('auth.continueGoogle')}</AppText>
          </Pressable>
        </View>

        <View style={styles.divider}>
          <View style={[styles.line, { backgroundColor: c.border }]} />
          <AppText variant="caption" color="muted">{t('auth.orEmail')}</AppText>
          <View style={[styles.line, { backgroundColor: c.border }]} />
        </View>

        <View style={{ gap: 12 }} onLayout={onAnchorLayout}>
          <View style={{ gap: 6 }}>
            <AppText variant="caption" color="muted">{t('auth.email')}</AppText>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder={t('auth.emailPlaceholder')}
              placeholderTextColor={c.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordRef.current?.focus()}
              onBlur={() => setTouched((v) => ({ ...v, email: true }))}
              style={[styles.input, { borderColor: showEmailError ? c.down : c.border, backgroundColor: c.surface, color: c.text }]}
            />
            {showEmailError ? <AppText variant="caption" style={{ color: c.down }}>{emailError}</AppText> : null}
          </View>
          <View style={{ gap: 6 }}>
            <AppText variant="caption" color="muted">{t('auth.password')}</AppText>
            <View style={[styles.pwWrap, { borderColor: showPasswordError ? c.down : c.border, backgroundColor: c.surface }]}>
              <TextInput
                ref={passwordRef}
                onBlur={() => setTouched((v) => ({ ...v, password: true }))}
                value={password}
                onChangeText={setPassword}
                placeholder={t('auth.passwordPlaceholder')}
                placeholderTextColor={c.muted}
                secureTextEntry={!showPw}
                autoCapitalize="none"
                autoComplete="current-password"
                textContentType="password"
                returnKeyType="go"
                onSubmitEditing={signIn}
                style={[styles.pwInput, { color: c.text }]}
              />
              <Pressable onPress={() => setShowPw((s) => !s)} style={styles.pwToggle}>
                <AppText variant="bodyMedium" color="brandText">
                  {showPw ? t('common.hide') : t('common.show')}
                </AppText>
              </Pressable>
            </View>
            {showPasswordError ? <AppText variant="caption" style={{ color: c.down }}>{passwordError}</AppText> : null}
          </View>
          <Pressable style={{ alignSelf: 'flex-end' }} onPress={() => {
              Keyboard.dismiss();
              router.push({ pathname: '/(auth)/forgot-password', params: isValidEmail(email) ? { email: email.trim() } : {} });
            }}>
            <AppText variant="bodyMedium" color="brandText">{t('auth.forgot')}</AppText>
          </Pressable>
        </View>

        <Pressable
          style={[styles.btn, { backgroundColor: c.brand }]}
          onPress={signIn}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{t('auth.signIn')}</AppText>
          )}
        </Pressable>

        <View style={{ flex: 1 }} />
        <View style={{ gap: 16, alignItems: 'center' }}>
          <Pressable onPress={() => router.push('/(auth)/sign-up')}>
            <AppText variant="body" color="muted">
              {t('auth.noAccount')}<AppText color="brandText" style={{ fontWeight: '500' }}>{t('auth.signUp')}</AppText>
            </AppText>
          </Pressable>
          <Pressable onPress={guest} disabled={guestLoading} hitSlop={8} style={{ minHeight: 24, justifyContent: 'center' }}>
            {guestLoading ? <ActivityIndicator /> : <AppText variant="bodyMedium" color="muted" style={{ textDecorationLine: 'underline' }}>{t('guest.continue')}</AppText>}
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, paddingHorizontal: 24, gap: 24 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { width: 32, height: 32, borderRadius: 8 },
  btn: {
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  appleMark: { marginRight: 8, marginTop: -2 },
  outline: { borderWidth: 1, backgroundColor: 'transparent' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  line: { flex: 1, height: 1 },
  input: { height: 48, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, fontSize: 15 },
  pwWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    paddingLeft: 14,
    paddingRight: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  pwInput: { flex: 1, minWidth: 0, fontSize: 15 },
  pwToggle: { height: 36, paddingHorizontal: 10, justifyContent: 'center', borderRadius: 8 },
});
