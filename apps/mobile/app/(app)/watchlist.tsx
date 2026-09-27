import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ScrollView, Swipeable } from 'react-native-gesture-handler';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { formatNumber } from '@/format/money';
import { stocks, watchlistIds } from '@/mock/data';

const CURRENCY = '₺';

const FRAMES = [
  { value: '1g', factor: 1 },
  { value: '1h', factor: 2.3 },
  { value: '1a', factor: 5.4 },
  { value: '1y', factor: -3.1 },
  { value: 'Maks', factor: 11.2 },
] as const;

type Frame = (typeof FRAMES)[number]['value'];

function chgText(pct: number) {
  const sign = pct > 0 ? '+' : pct < 0 ? '−' : '';
  return `${sign}${formatNumber(Math.abs(pct))}%`;
}

export default function WatchlistScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const [ids, setIds] = useState<string[]>(watchlistIds);
  const [frame, setFrame] = useState<Frame>('1g');

  const factor = FRAMES.find((f) => f.value === frame)!.factor;
  const rows = ids.map((id) => stocks.find((s) => s.id === id)).filter(Boolean) as typeof stocks;
  const chgColor = (pct: number) => (pct > 0 ? c.up : pct < 0 ? c.down : c.muted);

  function remove(id: string) {
    setIds((prev) => prev.filter((x) => x !== id));
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} hitSlop={6}>
          <Svg width={22} height={22} viewBox="0 0 20 20" fill="none" stroke={c.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M16 10H4M9 5l-5 5 5 5" />
          </Svg>
        </Pressable>
        <Pressable style={styles.iconBtn} hitSlop={6}>
          <Svg width={20} height={20} viewBox="0 0 20 20" fill={c.muted}>
            <Circle cx={4} cy={10} r={1.6} />
            <Circle cx={10} cy={10} r={1.6} />
            <Circle cx={16} cy={10} r={1.6} />
          </Svg>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ paddingHorizontal: 16, paddingTop: 8, gap: 4 }}>
          <AppText style={styles.bigTitle}>Takip Ettiklerim</AppText>
          <AppText variant="body" color="muted" tabular>{ids.length} hisse</AppText>
        </View>

        <View style={styles.segRow}>
          <AppText variant="body" color="muted">Varlıklar</AppText>
          <View style={[styles.seg, { backgroundColor: c.surface }]}>
            {FRAMES.map((f) => {
              const selected = f.value === frame;
              return (
                <Pressable
                  key={f.value}
                  onPress={() => setFrame(f.value)}
                  style={[styles.segBtn, selected ? [{ backgroundColor: c.raised }, theme.segmentShadow] : null]}
                >
                  <AppText variant="caption" style={{ fontWeight: '500', color: selected ? c.text : c.muted }}>
                    {f.value}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {rows.length > 0 ? (
          rows.map((s) => {
            const pct = s.changePct * factor;
            return (
              <Swipeable
                key={s.id}
                renderRightActions={() => (
                  <Pressable onPress={() => remove(s.id)} style={[styles.delete, { backgroundColor: c.down }]}>
                    <AppText variant="bodyMedium" style={{ color: '#fff', fontWeight: '600' }}>Kaldır</AppText>
                  </Pressable>
                )}
              >
                <Pressable
                  style={[styles.rowWrap, { backgroundColor: c.bg }]}
                  onPress={() => router.push(`/(app)/instrument/${s.id}`)}
                >
                  <View style={[styles.mono, { backgroundColor: c.surface, borderColor: c.border }]}>
                    <AppText variant="micro" color="muted" style={{ fontWeight: '600' }}>{s.sym.slice(0, 4)}</AppText>
                  </View>
                  <View style={[styles.rowInner, { borderBottomColor: c.border }]}>
                    <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                      <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{s.sym}</AppText>
                      <AppText variant="caption" color="muted" tabular>{CURRENCY}{formatNumber(s.price)}</AppText>
                    </View>
                    <AppText variant="bodyMedium" tabular style={{ fontWeight: '500', color: chgColor(pct) }}>
                      {chgText(pct)}
                    </AppText>
                  </View>
                </Pressable>
              </Swipeable>
            );
          })
        ) : (
          <View style={styles.empty}>
            <AppText variant="emphasis">Listen boş</AppText>
            <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>
              Keşfet'ten hisse bulup takip etmeye başla.
            </AppText>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingTop: 4,
  },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  bigTitle: { fontSize: 28, fontWeight: '600', letterSpacing: -0.28 },
  segRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 28,
    paddingBottom: 8,
  },
  seg: { flexDirection: 'row', height: 36, borderRadius: 10, padding: 3, gap: 2 },
  segBtn: { width: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 7 },
  rowWrap: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16 },
  mono: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  delete: { width: 96, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 24 },
});
