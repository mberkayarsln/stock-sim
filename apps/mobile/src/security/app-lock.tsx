import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { Illustration } from '@/illustrations/themed-svg';
import { AppText } from '@/components/app-text';
import { useAuth } from '@/auth/auth-provider';

const STORAGE_KEY = 'app_lock_enabled';
const RELOCK_AFTER_MS = 30000;

interface AppLockState {
  enabled: boolean;
  locked: boolean;
  restored: boolean;
  setEnabled: (enabled: boolean) => void;
  lock: () => void;
  unlock: () => void;
}

export const useAppLock = create<AppLockState>((set) => ({
  enabled: false,
  locked: false,
  restored: false,
  setEnabled: (enabled) => {
    set({ enabled, locked: false });
    AsyncStorage.setItem(STORAGE_KEY, enabled ? '1' : '0').catch(() => undefined);
  },
  lock: () => set((s) => (s.enabled ? { locked: true } : s)),
  unlock: () => set({ locked: false }),
}));

AsyncStorage.getItem(STORAGE_KEY)
  .then((v) => useAppLock.setState({ enabled: v === '1', locked: v === '1', restored: true }))
  .catch(() => useAppLock.setState({ restored: true }));

export async function biometricsAvailable(): Promise<boolean> {
  const [hardware, enrolled] = await Promise.all([LocalAuthentication.hasHardwareAsync(), LocalAuthentication.isEnrolledAsync()]);
  return hardware && enrolled;
}

const UNAVAILABLE = new Set(['not_enrolled', 'not_available', 'passcode_not_set']);

async function attempt(prompt: string, cancel: string): Promise<'ok' | 'failed' | 'unavailable'> {
  const result = await LocalAuthentication.authenticateAsync({ promptMessage: prompt, cancelLabel: cancel, disableDeviceFallback: false });
  if (result.success) return 'ok';
  return UNAVAILABLE.has(result.error) ? 'unavailable' : 'failed';
}

export async function authenticate(prompt: string, cancel: string): Promise<boolean> {
  return (await attempt(prompt, cancel)) === 'ok';
}

export function AppLockGate() {
  const theme = useTheme();
  const c = theme.colors;
  const { t } = useTranslation();
  const locked = useAppLock((s) => s.locked);
  const restored = useAppLock((s) => s.restored);
  const { signOut } = useAuth();
  const backgroundedAt = useRef<number | null>(null);
  const prompting = useRef(false);
  const promptWhenActive = useRef(false);
  const [busy, setBusy] = useState(false);

  const tryUnlock = async () => {
    if (prompting.current || !useAppLock.getState().locked) return;
    prompting.current = true;
    setBusy(true);
    const outcome = await attempt(t('lock.prompt'), t('common.cancel')).catch(() => 'failed' as const);
    if (outcome === 'ok') useAppLock.getState().unlock();
    if (outcome === 'unavailable') useAppLock.getState().setEnabled(false);
    prompting.current = false;
    setBusy(false);
  };

  const leave = async () => {
    useAppLock.getState().setEnabled(false);
    await signOut().catch(() => undefined);
  };

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        backgroundedAt.current = Date.now();
      } else if (state === 'active') {
        const returning = backgroundedAt.current !== null;
        if (returning && Date.now() - backgroundedAt.current! >= RELOCK_AFTER_MS) useAppLock.getState().lock();
        backgroundedAt.current = null;
        if (useAppLock.getState().locked && (returning || promptWhenActive.current)) {
          promptWhenActive.current = false;
          tryUnlock();
        }
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!locked) return;
    if (AppState.currentState === 'active') tryUnlock();
    else promptWhenActive.current = true;
  }, [locked]);

  if (!restored || !locked) return null;
  return (
    <View style={[StyleSheet.absoluteFill, styles.overlay, { backgroundColor: c.bg }]}>
      <Pressable onPress={tryUnlock} hitSlop={16}>
        <Illustration name="app-lock" style={styles.icon} />
      </Pressable>
      {busy ? null : (
        <View style={styles.actions}>
          <Pressable style={[styles.button, { backgroundColor: c.brand }]} onPress={tryUnlock}>
            <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{t('lock.unlock')}</AppText>
          </Pressable>
          <Pressable style={styles.leave} onPress={leave} hitSlop={8}>
            <AppText variant="bodyMedium" color="muted">{t('lock.signOut')}</AppText>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, zIndex: 1000 },
  icon: { width: 120 },
  actions: { position: 'absolute', left: 32, right: 32, bottom: 48, gap: 8 },
  button: { height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  leave: { height: 44, alignItems: 'center', justifyContent: 'center' },
});
