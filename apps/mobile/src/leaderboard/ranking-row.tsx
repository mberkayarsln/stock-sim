import { StyleSheet, View, ViewStyle, StyleProp } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { formatProfit, formatReturn } from '@/format/leaderboard';

export function MeChip() {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  return (
    <View style={[styles.chip, { borderColor: c.brand }]}>
      <AppText variant="micro" style={{ color: c.brandText, fontWeight: '600' }}>{t('leaderboard.you')}</AppText>
    </View>
  );
}

export function RankingRow({
  rank,
  name,
  returnPct,
  profit,
  me,
  style,
}: {
  rank: number;
  name: string;
  returnPct: string;
  profit: string;
  me: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors: c } = useTheme();
  const up = Number(returnPct) >= 0;
  return (
    <View style={[styles.row, me ? { backgroundColor: c.brandSubtle } : null, style]}>
      <AppText variant="body" tabular style={{ width: 40, textAlign: 'center', fontWeight: me ? '600' : '500', color: me ? c.brandText : c.muted }}>{rank}.</AppText>
      <View style={styles.name}>
        <AppText variant="body" numberOfLines={1} style={{ flexShrink: 1, fontWeight: '500' }}>{name}</AppText>
        {me ? <MeChip /> : null}
      </View>
      <View style={styles.values}>
        <AppText variant="body" tabular style={{ fontWeight: '500', color: up ? c.up : c.down }}>{formatReturn(returnPct)}</AppText>
        <AppText variant="caption" color="muted" tabular>{formatProfit(profit)}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8, paddingHorizontal: 28 },
  name: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 },
  values: { alignItems: 'flex-end', gap: 2 },
  chip: { height: 20, paddingHorizontal: 6, borderRadius: 6, borderWidth: 1, justifyContent: 'center' },
});
