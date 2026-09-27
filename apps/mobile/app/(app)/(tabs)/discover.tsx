import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { formatNumber } from '@/format/money';
import { indices, stocks } from '@/mock/data';

const CURRENCY = '₺';

const TABS = [
  { value: 'up', label: 'Yükselenler' },
  { value: 'down', label: 'Düşenler' },
  { value: 'vol', label: 'Hacim' },
  { value: 'pop', label: 'Popüler' },
] as const;

type TabValue = (typeof TABS)[number]['value'];

function chgText(pct: number) {
  const sign = pct > 0 ? '+' : pct < 0 ? '−' : '';
  return `${sign}${formatNumber(Math.abs(pct))}%`;
}

export default function DiscoverScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<TabValue>('up');

  const chgColor = (pct: number) => (pct > 0 ? c.up : pct < 0 ? c.down : c.muted);

  const rows = [...stocks].sort((a, b) => {
    if (tab === 'up') return b.changePct - a.changePct;
    if (tab === 'down') return a.changePct - b.changePct;
    return 0;
  });

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ paddingHorizontal: 16, paddingTop: 8, gap: 16 }}>
          <AppText variant="title">Keşfet</AppText>
          <Pressable
            style={[styles.searchPill, { backgroundColor: c.surface, borderColor: c.border }]}
            onPress={() => router.push('/(app)/search')}
          >
            <Svg width={16} height={16} viewBox="0 0 20 20" fill="none" stroke={c.muted} strokeWidth={1.8}>
              <Circle cx={9} cy={9} r={6} />
              <Line x1={13.5} y1={13.5} x2={17} y2={17} />
            </Svg>
            <AppText variant="body" color="muted">Hisse veya şirket ara</AppText>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16 }}
        >
          {indices.map((ix, i) => (
            <View
              key={ix.name}
              style={[
                styles.ixCell,
                i < indices.length - 1 && { borderRightWidth: 1, borderRightColor: c.border },
              ]}
            >
              <AppText variant="caption" color="muted" numberOfLines={1}>{ix.name}</AppText>
              <AppText variant="bodyMedium" tabular numberOfLines={1} style={{ fontWeight: '500' }}>{ix.val}</AppText>
              <AppText variant="caption" tabular style={{ fontWeight: '500', color: chgColor(ix.changePct) }}>
                {chgText(ix.changePct)}
              </AppText>
            </View>
          ))}
        </ScrollView>

        <View style={{ paddingHorizontal: 16, paddingTop: 28, paddingBottom: 12, gap: 12 }}>
          <AppText variant="emphasis">Günün öne çıkanları</AppText>
          <View style={[styles.tabs, { backgroundColor: c.surface }]}>
            {TABS.map((t) => {
              const selected = t.value === tab;
              return (
                <Pressable
                  key={t.value}
                  onPress={() => setTab(t.value)}
                  style={[styles.tab, selected ? [{ backgroundColor: c.raised }, theme.segmentShadow] : null]}
                >
                  <AppText variant="caption" style={{ fontWeight: '500', color: selected ? c.text : c.muted }}>
                    {t.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
          {rows.map((s, i) => (
            <Pressable
              key={s.id}
              style={[styles.row, { borderBottomColor: c.border }]}
              onPress={() => router.push(`/(app)/instrument/${s.id}`)}
            >
              <AppText variant="caption" color="muted" tabular style={styles.rank}>{i + 1}</AppText>
              <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{s.sym}</AppText>
                <AppText variant="caption" color="muted" numberOfLines={1}>{s.name}</AppText>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 2 }}>
                <AppText variant="bodyMedium" tabular style={{ fontWeight: '500' }}>{CURRENCY}{formatNumber(s.price)}</AppText>
                <AppText variant="caption" tabular style={{ fontWeight: '500', color: chgColor(s.changePct) }}>
                  {chgText(s.changePct)}
                </AppText>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  ixCell: {
    gap: 2,
    paddingRight: 16,
    marginRight: 16,
  },
  tabs: { flexDirection: 'row', height: 40, borderRadius: 12, padding: 3, gap: 2 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1 },
  rank: { width: 16 },
});
