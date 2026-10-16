import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { Illustration } from '@/illustrations/themed-svg';
import { AppText } from '@/components/app-text';
import { useLeaderboardSummary } from '@/api/hooks';
import { formatCount, formatProfit, formatReturn } from '@/format/leaderboard';
import { direction } from '@/format/money';
import { trendColor } from '@/theme/trend';

function trophyFor(rank: number): string {
  return rank >= 1 && rank <= 3 ? `home-leaderboard-${rank}` : 'home-leaderboard';
}

export function LeaderboardHomeCard() {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const summary = useLeaderboardSummary();
  const data = summary.data;
  if (!data) return null;

  const open = () => router.push('/(app)/leaderboard');

  if (data.guest) {
    return (
      <Pressable onPress={() => router.push('/(app)/create-account')} style={[styles.card, styles.row, { backgroundColor: c.surface }]}>
        <Illustration name="first-trade" style={{ width: 48 }} />
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          <AppText variant="caption" color="muted">{t('leaderboard.weekly')}</AppText>
          <AppText variant="body" style={{ fontWeight: '500' }}>{t('guest.homeCard')}</AppText>
        </View>
        <AppText style={{ fontSize: 20, color: c.muted }}>›</AppText>
      </Pressable>
    );
  }

  if (!data.eligible) {
    return (
      <Pressable onPress={open} style={[styles.card, { backgroundColor: c.surface, gap: 12 }]}>
        <View style={{ gap: 4 }}>
          <AppText variant="caption" color="muted">{t('leaderboard.weekly')}</AppText>
          <AppText variant="body" style={{ fontWeight: '500', lineHeight: 21 }}>{t('leaderboard.joinTitle')}</AppText>
        </View>
        <Pressable onPress={() => router.push('/(app)/(tabs)/discover')} style={[styles.outline, { borderColor: c.border, backgroundColor: c.bg }]}>
          <AppText variant="body" style={{ color: c.brandText, fontWeight: '600' }}>{t('leaderboard.goDiscover')}</AppText>
        </Pressable>
      </Pressable>
    );
  }

  if (!data.visible) {
    return (
      <Pressable onPress={open} style={[styles.card, styles.row, { backgroundColor: c.surface }]}>
        <Illustration name="leaderboard-hidden" style={{ width: 48 }} />
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          <AppText variant="caption" color="muted">{t('leaderboard.weekly')}</AppText>
          <AppText variant="body" style={{ fontWeight: '500' }}>{t('leaderboard.homeHidden')}</AppText>
        </View>
        <Pressable onPress={() => router.push('/(app)/settings')} hitSlop={8} style={styles.link}>
          <AppText variant="body" style={{ color: c.brandText, fontWeight: '500' }}>{t('leaderboard.settingsLink')}</AppText>
        </Pressable>
      </Pressable>
    );
  }

  return (
    <Pressable onPress={open} style={[styles.card, styles.row, { backgroundColor: c.surface }, data.me ? styles.ranked : null]}>
      {data.me ? <Illustration name={trophyFor(data.me.rank)} style={{ width: 44 }} /> : null}
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        <AppText variant="caption" color="muted">{t('leaderboard.weekly')}</AppText>
        {data.me ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
              <AppText tabular style={[styles.rank, { color: c.text }]}>{data.me.rank}.</AppText>
              <AppText variant="body" tabular style={{ fontWeight: '600', color: trendColor(direction(data.me.returnPct), c) }}>{formatReturn(data.me.returnPct)}</AppText>
              <AppText variant="caption" color="muted" tabular>{formatProfit(data.me.profit)}</AppText>
            </View>
            <AppText variant="caption" color="muted" tabular>{t('leaderboard.outOf', { n: formatCount(data.total) })}</AppText>
          </>
        ) : (
          <AppText variant="body" style={{ fontWeight: '500' }}>{t('leaderboard.computingTitle')}</AppText>
        )}
      </View>
      <AppText style={{ fontSize: 20, color: c.muted }}>›</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, marginBottom: 8, padding: 16, borderRadius: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  ranked: { paddingRight: 12 },
  rank: { fontSize: 28, fontWeight: '600', letterSpacing: -0.56, lineHeight: 32 },
  outline: { height: 44, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  link: { height: 44, justifyContent: 'center' },
});
