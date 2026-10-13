import { useEffect, useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { Illustration } from '@/illustrations/themed-svg';
import { useMarketStatus } from '@/api/hooks';
import { formatDuration } from '@/format/leaderboard';

function useMinuteTick(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export function MarketClosedCard({ style }: { style?: StyleProp<ViewStyle> }) {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const status = useMarketStatus();
  const now = useMinuteTick();
  if (!status.data || status.data.open) return null;

  const left = new Date(status.data.nextOpen).getTime() - now;
  return (
    <View style={[styles.card, { backgroundColor: c.surface }, style]}>
      <Illustration name="market-closed" style={styles.art} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{t('market.closedTitle')}</AppText>
        <AppText variant="caption" color="muted" tabular>
          {left > 0 ? t('market.opensIn', { time: formatDuration(left, t) }) : t('market.opensSoon')}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingLeft: 8, paddingRight: 16, borderRadius: 16 },
  art: { width: 56 },
});
