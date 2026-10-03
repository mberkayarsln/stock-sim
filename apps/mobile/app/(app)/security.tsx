import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { supabase } from '@/auth/supabase';
import { useAuth } from '@/auth/auth-provider';
import { signInMethod } from '@/auth/sign-in-method';
import { authErrorMessage } from '@/auth/auth-errors';
import { authenticate, biometricsAvailable, useAppLock } from '@/security/app-lock';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { useToast } from '@/components/toast';
import { useTranslation } from 'react-i18next';

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const theme = useTheme();
  return (
    <Pressable onPress={onToggle} style={[styles.switch, { backgroundColor: on ? theme.colors.brand : theme.colors.border }]}>
      <View style={[styles.knob, { left: on ? 22 : 2 }]} />
    </Pressable>
  );
}

export default function SecurityScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { session } = useAuth();
  const { t } = useTranslation();

  const method = signInMethod(session);
  const provider = method.provider;
  const isEmailUser = method.password;
  const providerLabel = provider === 'google' ? 'Google' : provider === 'apple' ? 'Apple' : provider;

  const [current, setCurrent] = useState('');
  const [currentError, setCurrentError] = useState<string | null>(null);
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [pending, setPending] = useState(false);
  const lockEnabled = useAppLock((s) => s.enabled);
  const setLockEnabled = useAppLock((s) => s.setEnabled);

  async function toggleLock() {
    if (lockEnabled) {
      setLockEnabled(false);
      return;
    }
    if (!(await biometricsAvailable())) {
      toast.show(t('security.biometricsUnavailable'));
      return;
    }
    if (await authenticate(t('lock.prompt'), t('common.cancel'))) setLockEnabled(true);
  }

  const rules = [
    { label: t('security.ruleLength'), ok: next.length >= 8 },
    { label: t('security.ruleDigit'), ok: /\d/.test(next) },
    { label: t('security.ruleUpper'), ok: /[A-ZÇĞİÖŞÜ]/.test(next) },
  ];
  const mismatch = confirm.length > 0 && confirm !== next;
  const valid = current.length > 0 && rules.every((r) => r.ok) && next === confirm && !pending;

  async function submit() {
    const email = session?.user.email;
    if (!email) return;
    setPending(true);
    const check = await supabase.auth.signInWithPassword({ email, password: current });
    if (check.error) {
      setPending(false);
      if (check.error.code === 'invalid_credentials') setCurrentError(t('security.currentWrong'));
      else toast.show(authErrorMessage(check.error));
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: next });
    setPending(false);
    if (error) {
      toast.show(authErrorMessage(error));
      return;
    }
    setCurrent('');
    setNext('');
    setConfirm('');
    toast.show(t('security.updated'));
  }

  const pwInputStyle = [styles.pwInput, { color: c.text }];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.nav}>
        <Pressable onPress={() => router.back()} hitSlop={6} style={styles.back}>
          <AppText style={{ fontSize: 28, color: c.brandText, lineHeight: 30 }}>‹</AppText>
        </Pressable>
        <AppText variant="emphasis" style={{ textAlign: 'center' }}>{t('security.title')}</AppText>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {!isEmailUser ? (
          <>
            <AppText variant="caption" color="muted" style={styles.groupHead}>{t('security.signInMethod')}</AppText>
            <View style={[styles.infoCard, { backgroundColor: c.surface }]}>
              <AppText variant="bodyMedium" style={{ fontWeight: '500' }}>{t('security.signedInWith', { provider: providerLabel })}</AppText>
              <AppText variant="caption" color="muted">{t('security.noPassword', { provider: providerLabel })}</AppText>
            </View>
          </>
        ) : (
          <>
        <View style={styles.sectionHead}>
          <AppText variant="caption" color="muted" style={{ fontWeight: '500' }}>{t('security.change')}</AppText>
        </View>

        <View style={{ paddingHorizontal: 16, gap: 12 }}>
          {[
            {
              key: 'current',
              label: t('security.currentPassword'),
              value: current,
              set: (v: string) => {
                setCurrent(v);
                setCurrentError(null);
              },
              error: currentError,
              content: 'password' as const,
            },
            { key: 'next', label: t('security.newPassword'), value: next, set: setNext, error: null, content: 'newPassword' as const },
            {
              key: 'confirm',
              label: t('security.confirmPassword'),
              value: confirm,
              set: setConfirm,
              error: mismatch ? t('security.mismatch') : null,
              content: 'newPassword' as const,
            },
          ].map((f) => (
            <View key={f.key} style={{ gap: 6 }}>
              <View style={[styles.pwWrap, { borderColor: f.error ? c.down : c.border, backgroundColor: c.surface }]}>
                <TextInput
                  value={f.value}
                  onChangeText={f.set}
                  placeholder={f.label}
                  placeholderTextColor={c.muted}
                  secureTextEntry={f.key === 'current' || !show}
                  autoCapitalize="none"
                  textContentType={f.content}
                  style={pwInputStyle}
                />
              </View>
              {f.error ? <AppText variant="caption" style={{ color: c.down }}>{f.error}</AppText> : null}
            </View>
          ))}

          <View style={styles.rulesRow}>
            <View style={{ gap: 6, paddingTop: 4 }}>
              {rules.map((r) => (
                <View key={r.label} style={styles.rule}>
                  <View style={[styles.check, { borderColor: r.ok ? c.brand : c.muted, backgroundColor: r.ok ? c.brand : 'transparent' }]}>
                    {r.ok ? (
                      <Svg width={10} height={10} viewBox="0 0 20 20" fill="none" stroke={c.bg} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                        <Path d="M4.5 10.5l3.5 3.5 7.5-8" />
                      </Svg>
                    ) : null}
                  </View>
                  <AppText variant="caption" style={{ color: r.ok ? c.brandText : c.muted }}>{r.label}</AppText>
                </View>
              ))}
            </View>
            <Pressable onPress={() => setShow((s) => !s)} hitSlop={6} style={{ height: 32, justifyContent: 'center', paddingHorizontal: 4 }}>
              <AppText variant="bodyMedium" color="brandText">{show ? t('security.hide') : t('security.show')}</AppText>
            </Pressable>
          </View>

          <Pressable onPress={submit} disabled={!valid} style={[styles.submit, { backgroundColor: valid ? c.brand : c.surface }]}>
            <AppText variant="bodyMedium" style={{ fontWeight: '600', color: valid ? '#FFFFFF' : c.muted }}>{t('security.submit')}</AppText>
          </Pressable>
        </View>
          </>
        )}

        <AppText variant="caption" color="muted" style={styles.groupHead}>{t('security.signInSecurity')}</AppText>
        <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
          <ToggleRow label={t('security.faceId')} hint={t('security.faceIdHint')} on={lockEnabled} onToggle={toggleLock} border />
        </View>
      </ScrollView>
    </View>
  );
}

function ToggleRow({ label, hint, on, onToggle, border }: { label: string; hint: string; on: boolean; onToggle: () => void; border?: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.toggleRow, border ? { borderBottomWidth: 1, borderBottomColor: theme.colors.border } : null]}>
      <View style={{ gap: 2, minWidth: 0, flex: 1 }}>
        <AppText variant="body">{label}</AppText>
        <AppText variant="caption" color="muted">{hint}</AppText>
      </View>
      <Toggle on={on} onToggle={onToggle} />
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  back: { width: 44, height: 44, alignItems: 'flex-start', justifyContent: 'center' },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 24, paddingBottom: 8 },
  infoCard: { marginHorizontal: 16, padding: 16, borderRadius: 16, gap: 4 },
  pwWrap: { flexDirection: 'row', alignItems: 'center', height: 48, paddingLeft: 14, paddingRight: 6, borderRadius: 12, borderWidth: 1 },
  pwInput: { flex: 1, minWidth: 0, fontSize: 15 },
  rulesRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  check: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  submit: { height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  groupHead: { paddingHorizontal: 16, paddingTop: 32, paddingBottom: 8, fontWeight: '500' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  switch: { width: 51, height: 31, borderRadius: 16, justifyContent: 'center' },
  knob: { position: 'absolute', top: 2, width: 27, height: 27, borderRadius: 14, backgroundColor: '#FFFFFF' },
});
