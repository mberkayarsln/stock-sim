import { useEffect, useRef, useState } from 'react';
import { AppState, Image, Pressable, StyleSheet, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';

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

export async function authenticate(prompt: string, cancel: string): Promise<boolean> {
  const result = await LocalAuthentication.authenticateAsync({ promptMessage: prompt, cancelLabel: cancel, disableDeviceFallback: false });
  return result.success;
}

export function AppLockGate() {
  const theme = useTheme();
  const c = theme.colors;
  const { t } = useTranslation();
  const locked = useAppLock((s) => s.locked);
  const restored = useAppLock((s) => s.restored);
  const backgroundedAt = useRef<number | null>(null);
  const prompting = useRef(false);
  const [failed, setFailed] = useState(false);

  const tryUnlock = async () => {
    if (prompting.current) return;
    prompting.current = true;
    setFailed(false);
    try {
      if (await authenticate(t('lock.prompt'), t('common.cancel'))) useAppLock.getState().unlock();
      else setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      prompting.current = false;
    }
  };

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        backgroundedAt.current = Date.now();
      } else if (state === 'active' && backgroundedAt.current !== null) {
        if (Date.now() - backgroundedAt.current >= RELOCK_AFTER_MS) useAppLock.getState().lock();
        backgroundedAt.current = null;
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (locked && AppState.currentState === 'active') tryUnlock();
  }, [locked]);

  if (!restored || !locked) return null;
  return (
    <View style={[StyleSheet.absoluteFill, styles.overlay, { backgroundColor: c.bg }]}>
      <Pressable onPress={tryUnlock} hitSlop={16}>
        <Image source={require('../../assets/images/icon.png')} style={styles.icon} />
      </Pressable>
      {failed ? (
        <Pressable style={[styles.button, { backgroundColor: c.brand }]} onPress={tryUnlock}>
          <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{t('lock.unlock')}</AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, zIndex: 1000 },
  icon: { width: 96, height: 96, borderRadius: 22 },
  button: { position: 'absolute', left: 32, right: 32, bottom: 64, height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
