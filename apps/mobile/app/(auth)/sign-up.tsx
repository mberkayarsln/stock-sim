import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '@/auth/supabase';
import { signInWithApple, signInWithProvider } from '@/auth/oauth';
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

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [agree, setAgree] = useState(false);
  const [loading, setLoading] = useState(false);

  const rules = [
    { label: t('auth.ruleLength'), ok: password.length >= 8 },
    { label: t('auth.ruleDigit'), ok: /\d/.test(password) },
    { label: t('auth.ruleUpper'), ok: /[A-ZÇĞİÖŞÜ]/.test(password) },
  ];
  const valid = name.trim().length > 0 && /\S+@\S+\.\S+/.test(email) && rules.every((r) => r.ok) && agree && !loading;

  async function signUp() {
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: name.trim() } },
    });
    setLoading(false);
    if (error) {
      toast.show(error.message);
      return;
    }
    if (!data.session) {
      toast.show(t('auth.signedUpVerify'));
      router.back();
    }
  }

  async function apple() {
    if (Platform.OS !== 'ios') {
      try { await signInWithProvider('apple'); } catch (e) { toast.show(t('auth.appleError', { message: String(e) })); }
      return;
    }
    try {
      await signInWithApple();
    } catch (e) {
      if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return;
      toast.show(t('auth.appleError', { message: String(e) }));
    }
  }

  async function google() {
    try { await signInWithProvider('google'); } catch (e) { toast.show(t('auth.googleError', { message: String(e) })); }
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.nav}>
        <Pressable onPress={() => router.back()} hitSlop={6} style={styles.back}>
          <AppText variant="emphasis" color="brandText">{t('auth.backLink')}</AppText>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: insets.bottom + 32, gap: 20, flexGrow: 1 }}>
        <View style={{ gap: 8 }}>
          <AppText style={styles.title}>{t('auth.createAccount')}</AppText>
          <AppText variant="body" color="muted">{t('auth.createSubtitle')}</AppText>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable style={[styles.oauth, { backgroundColor: c.text }]} onPress={apple}>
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
          <Labeled label={t('auth.fullName')}>
            <TextInput value={name} onChangeText={setName} placeholder={t('auth.fullNamePlaceholder')} placeholderTextColor={c.muted}
              style={[styles.input, { borderColor: c.border, backgroundColor: c.surface, color: c.text }]} />
          </Labeled>
          <Labeled label={t('auth.email')}>
            <TextInput value={email} onChangeText={setEmail} placeholder={t('auth.emailPlaceholder')} placeholderTextColor={c.muted}
              keyboardType="email-address" autoCapitalize="none"
              style={[styles.input, { borderColor: c.border, backgroundColor: c.surface, color: c.text }]} />
          </Labeled>
          <Labeled label={t('auth.password')}>
            <View style={[styles.pwWrap, { borderColor: c.border, backgroundColor: c.surface }]}>
              <TextInput value={password} onChangeText={setPassword} placeholder={t('auth.passwordCreate')} placeholderTextColor={c.muted}
                secureTextEntry={!showPw} autoCapitalize="none" style={[styles.pwInput, { color: c.text }]} />
              <Pressable onPress={() => setShowPw((s) => !s)} style={styles.pwToggle} hitSlop={6}>
                <AppText variant="bodyMedium" color="brandText">{showPw ? t('common.hide') : t('common.show')}</AppText>
              </Pressable>
            </View>
            <View style={styles.rules}>
              {rules.map((r) => (
                <View key={r.label} style={styles.rule}>
                  <AppText variant="caption" style={{ width: 12, textAlign: 'center', color: r.ok ? c.brandText : c.muted }}>
                    {r.ok ? '✓' : '·'}
                  </AppText>
                  <AppText variant="caption" style={{ color: r.ok ? c.brandText : c.muted, fontWeight: r.ok ? '500' : '400' }}>
                    {r.label}
                  </AppText>
                </View>
              ))}
            </View>
          </Labeled>
        </View>

        <Pressable style={styles.agreeRow} onPress={() => setAgree((v) => !v)}>
          <View style={[styles.checkbox, { borderColor: agree ? c.brand : c.border, backgroundColor: agree ? c.brandSubtle : c.surface }]}>
            {agree ? <AppText variant="caption" color="brandText" style={{ fontWeight: '700' }}>✓</AppText> : null}
          </View>
          <AppText variant="caption" color="muted" style={{ flex: 1, lineHeight: 19 }}>
            {t('auth.agreePrefix')}
            <AppText variant="caption" color="brandText" style={{ fontWeight: '500' }}>{t('auth.agreeTerms')}</AppText>
            {t('auth.agreeAnd')}
            <AppText variant="caption" color="brandText" style={{ fontWeight: '500' }}>{t('auth.agreePrivacy')}</AppText>
            {t('auth.agreeSuffix')}
          </AppText>
        </Pressable>

        <Pressable style={[styles.submit, { backgroundColor: c.brand, opacity: valid ? 1 : 0.4 }]} disabled={!valid} onPress={signUp}>
          {loading ? <ActivityIndicator color="#FFFFFF" /> : <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{t('auth.createAccount')}</AppText>}
        </Pressable>

        <View style={{ flex: 1 }} />
        <Pressable onPress={() => router.back()} style={{ alignItems: 'center' }}>
          <AppText variant="body" color="muted">
            {t('auth.haveAccount')}<AppText color="brandText" style={{ fontWeight: '500' }}>{t('auth.signIn')}</AppText>
          </AppText>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="caption" color="muted">{label}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  back: { height: 44, paddingHorizontal: 12, justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '600', letterSpacing: -0.56, lineHeight: 32 },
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
