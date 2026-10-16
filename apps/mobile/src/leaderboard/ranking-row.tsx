import { StyleSheet, View, ViewStyle, StyleProp } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { formatReturn } from '@/format/leaderboard';
import { Avatar, initialsOf } from '@/components/avatar';
import { direction } from '@/format/money';
import { trendColor } from '@/theme/trend';

export const RANK_SLOT = 32;

export function MeChip() {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  return (
    <View style={[styles.chip, { borderColor: c.brand }]}>
      <AppText variant="micro" style={{ color: c.brandText, fontWeight: '600' }}>{t('leaderboard.you')}</AppText>
    </View>
  );
}

export function RankBadge({ rank }: { rank: number }) {
  const { colors: c } = useTheme();
  if (rank === 1) {
    return (
      <View style={[styles.badge, { backgroundColor: c.medal1 }]}>
        <Svg width={16} height={16} viewBox="0 0 20 20" fill="none">
          <Path d="M6 3h8v4.5a4 4 0 01-8 0V3z" fill={c.medal1Text} />
          <Path d="M6 5H3.5c0 2.5 1.2 4 3.2 4.3M14 5h2.5c0 2.5-1.2 4-3.2 4.3" stroke={c.medal1Text} strokeWidth={1.6} strokeLinecap="round" />
          <Rect x={9} y={11} width={2} height={3} fill={c.medal1Text} />
          <Rect x={6.5} y={14} width={7} height={2.5} rx={1} fill={c.medal1Text} />
        </Svg>
      </View>
    );
  }
  if (rank <= 3) {
    const [bg, fg] = rank === 2 ? [c.medal2, c.medal2Text] : [c.medal3, c.medal3Text];
    return (
      <View style={[styles.badge, { backgroundColor: bg }]}>
        <AppText variant="bodyMedium" tabular style={{ fontWeight: '700', color: fg }}>{rank}</AppText>
      </View>
    );
  }
  return (
    <View style={styles.slot}>
      <AppText tabular numberOfLines={1} style={{ fontSize: rank >= 1000 ? 15 : 17, fontWeight: '700', color: c.brandText }}>{rank}</AppText>
    </View>
  );
}

export function ReturnPill({ value }: { value: string }) {
  const { colors: c } = useTheme();
  const dir = direction(Number(value));
  const tone = trendColor(dir, c);
  return (
    <View style={[styles.pill, { backgroundColor: dir === 'up' ? c.upSubtle : dir === 'down' ? c.downSubtle : c.surface }]}>
      <AppText variant="bodyMedium" tabular style={{ fontWeight: '600', color: tone }}>{formatReturn(value)}</AppText>
    </View>
  );
}

export function RankingRow({
  rank,
  name,
  avatar,
  returnPct,
  me,
  style,
}: {
  rank: number;
  name: string;
  avatar?: string | null;
  returnPct: string;
  me: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors: c } = useTheme();
  const tint = me ? c.brandSubtle : rank === 1 ? c.medal1Row : undefined;
  return (
    <View style={[styles.row, tint ? { backgroundColor: tint } : null, style]}>
      <RankBadge rank={rank} />
      <Avatar avatar={avatar} initials={initialsOf(name)} size={32} />
      <View style={styles.name}>
        <AppText variant="body" numberOfLines={1} style={{ flexShrink: 1, fontSize: 16, fontWeight: me || rank === 1 ? '600' : '500' }}>{name}</AppText>
        {me ? <MeChip /> : null}
      </View>
      <ReturnPill value={returnPct} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 10, paddingHorizontal: 16 },
  name: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { width: RANK_SLOT, height: RANK_SLOT, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  slot: { minWidth: RANK_SLOT, alignItems: 'center' },
  pill: { height: 30, paddingHorizontal: 10, borderRadius: 8, justifyContent: 'center' },
  chip: { height: 20, paddingHorizontal: 6, borderRadius: 6, borderWidth: 1, justifyContent: 'center' },
});
