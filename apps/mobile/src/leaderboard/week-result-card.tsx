import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { Illustration } from '@/illustrations/themed-svg';
import { useNotifications } from '@/api/hooks';
import { formatReturn } from '@/format/leaderboard';
import { direction } from '@/format/money';
import { trendColor } from '@/theme/trend';

const SHOW_FOR_MS = 7 * 86_400_000;
const SEEN_KEY = (userId: string, key: string) => `leaderboard_result_seen:${userId}:${key}`;

export function WeekResultCard({ userId }: { userId: string }) {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const notifications = useNotifications();
  const latest = (notifications.data ?? []).find((n) => n.kind === 'leaderboard' && n.leaderboard);
  const result = latest && Date.now() - new Date(latest.createdAt).getTime() < SHOW_FOR_MS ? latest.leaderboard : null;
  const [seen, setSeen] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    if (!result) return;
    let active = true;
    AsyncStorage.getItem(SEEN_KEY(userId, result.key))
      .then((v) => active && setSeen(v ? result.key : null))
      .catch(() => active && setSeen(null));
    return () => {
      active = false;
    };
  }, [result?.key, userId]);

  if (!result || seen === undefined || seen === result.key) return null;

  function dismiss() {
    if (!result) return;
    setSeen(result.key);
    AsyncStorage.setItem(SEEN_KEY(userId, result.key), '1').catch(() => undefined);
  }

  const podium = result.rank <= 3;
  const tone = trendColor(direction(Number(result.returnPct)), c);
  return (
    <View style={[styles.card, { backgroundColor: podium ? c.medal1Row : c.brandSubtle }]}>
      <Illustration name={podium ? 'week-podium' : 'week-rising'} style={styles.art} />
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        <AppText variant="bodyMedium" style={{ fontWeight: '700', lineHeight: 20 }}>{t('leaderboard.resultTitle', { rank: result.rank })}</AppText>
        <AppText variant="caption" color="muted" style={{ lineHeight: 18 }}>
          {podium ? t('leaderboard.resultPodium') : t('leaderboard.resultRising')}{' '}
          <AppText variant="caption" tabular style={{ fontWeight: '600', color: tone }}>{formatReturn(result.returnPct)}</AppText>
        </AppText>
      </View>
      <Pressable onPress={dismiss} hitSlop={10} style={styles.close} accessibilityLabel={t('leaderboard.resultClose')}>
        <AppText style={{ fontSize: 20, lineHeight: 22, color: c.muted }}>×</AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingLeft: 8, paddingRight: 12, borderRadius: 16 },
  art: { width: 72 },
  close: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
});
