import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { PrimaryButton } from '@/components/primary-button';
import { Illustration } from '@/illustrations/themed-svg';
import { useLeaderboardSummary } from '@/api/hooks';
import { useTaskGuide } from '@/guide/task-guide';
import { useTour } from '@/tour/tour-store';

const SEEN_KEY = (userId: string) => `first_trade_celebrated:${userId}`;

export function FirstTradeSheet({ userId }: { userId: string }) {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const summary = useLeaderboardSummary();
  const eligible = summary.data?.eligible;
  const previous = useRef<boolean | undefined>(undefined);
  const [pending, setPending] = useState(false);
  const guideBusy = useTaskGuide((s) => !!s.active || !!s.completed);
  const tourActive = useTour((s) => s.active);

  useEffect(() => {
    if (eligible === undefined) return;
    const was = previous.current;
    previous.current = eligible;
    if (was !== false || !eligible) return;
    AsyncStorage.getItem(SEEN_KEY(userId))
      .then((seen) => {
        if (!seen) setPending(true);
      })
      .catch(() => undefined);
  }, [eligible, userId]);

  function close() {
    setPending(false);
    AsyncStorage.setItem(SEEN_KEY(userId), '1').catch(() => undefined);
  }

  function openLeaderboard() {
    close();
    router.push('/(app)/leaderboard');
  }

  return (
    <Modal visible={pending && !guideBusy && !tourActive} transparent animationType="slide" onRequestClose={close}>
      <View style={styles.fill}>
        <Pressable style={styles.overlay} onPress={close} />
        <View style={[styles.sheet, { backgroundColor: c.bg, paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: c.border }]} />
          </View>
          <Illustration name="first-trade" style={styles.art} />
          <View style={{ gap: 6, alignItems: 'center', marginBottom: 24 }}>
            <AppText variant="section" style={{ textAlign: 'center' }}>{t('celebrate.firstTradeTitle')}</AppText>
            <AppText variant="body" color="muted" style={{ textAlign: 'center', lineHeight: 22 }}>{t('celebrate.firstTradeBody')}</AppText>
          </View>
          <PrimaryButton label={t('celebrate.seeLeaderboard')} onPress={openLeaderboard} />
          <Pressable onPress={close} style={styles.secondary} hitSlop={8}>
            <AppText variant="bodyMedium" style={{ color: c.brandText, fontWeight: '600' }}>{t('celebrate.ok')}</AppText>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 16 },
  handleWrap: { alignItems: 'center', paddingTop: 8, paddingBottom: 12 },
  handle: { width: 36, height: 5, borderRadius: 3 },
  art: { width: 120, alignSelf: 'center', marginBottom: 12 },
  secondary: { height: 44, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
});
