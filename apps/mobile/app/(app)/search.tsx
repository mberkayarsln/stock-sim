import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { formatNumber } from '@/format/money';
import { stocks } from '@/mock/data';

const CURRENCY = '₺';

function chgText(pct: number) {
  const sign = pct > 0 ? '+' : pct < 0 ? '−' : '';
  return `${sign}${formatNumber(Math.abs(pct))}%`;
}

export default function SearchScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<string[]>(['thyao', 'garan', 'asels']);

  const q = query.trim();
  const hasQuery = q.length > 0;

  const results = useMemo(() => {
    if (!hasQuery) return [];
    const up = q.toLocaleUpperCase('tr');
    return stocks.filter(
      (s) => s.sym.toLocaleUpperCase('tr').includes(up) || s.name.toLocaleUpperCase('tr').includes(up),
    );
  }, [q, hasQuery]);

  const recentStocks = recent.map((id) => stocks.find((s) => s.id === id)).filter(Boolean) as typeof stocks;
  const rows = hasQuery ? results : recentStocks;

  const chgColor = (pct: number) => (pct > 0 ? c.up : pct < 0 ? c.down : c.muted);

  function open(id: string) {
    setRecent((r) => [id, ...r.filter((x) => x !== id)].slice(0, 8));
    router.push(`/(app)/instrument/${id}`);
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.searchBar}>
        <View style={[styles.search, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Svg width={16} height={16} viewBox="0 0 20 20" fill="none" stroke={c.muted} strokeWidth={1.8}>
            <Circle cx={9} cy={9} r={6} />
            <Line x1={13.5} y1={13.5} x2={17} y2={17} />
          </Svg>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Hisse veya şirket ara"
            placeholderTextColor={c.muted}
            autoFocus
            style={[styles.input, { color: c.text }]}
          />
          {hasQuery ? (
            <Pressable onPress={() => setQuery('')} hitSlop={6} style={styles.clear}>
              <AppText style={{ fontSize: 18, lineHeight: 20, color: c.muted }}>×</AppText>
            </Pressable>
          ) : null}
        </View>
        <Pressable onPress={() => router.back()} style={styles.cancel}>
          <AppText variant="bodyMedium" color="brandText">Vazgeç</AppText>
        </Pressable>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled">
        {!hasQuery && recentStocks.length > 0 ? (
          <View style={styles.recentHead}>
            <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>Son görüntülenenler</AppText>
            <Pressable onPress={() => setRecent([])} style={styles.headBtn}>
              <AppText variant="bodyMedium" color="brandText">Temizle</AppText>
            </Pressable>
          </View>
        ) : null}

        {hasQuery && results.length > 0 ? (
          <AppText variant="caption" color="muted" tabular style={styles.resultsHead}>
            {results.length} sonuç
          </AppText>
        ) : null}

        {rows.length > 0 ? (
          <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
            {rows.map((s) => (
              <Pressable
                key={s.id}
                style={[styles.row, { borderBottomColor: c.border }]}
                onPress={() => open(s.id)}
              >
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
        ) : null}

        {!hasQuery && recentStocks.length === 0 ? (
          <View style={styles.empty}>
            <AppText variant="emphasis">Henüz bir şey aramadın</AppText>
            <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>
              Baktığın hisseler burada listelenir.
            </AppText>
          </View>
        ) : null}

        {hasQuery && results.length === 0 ? (
          <View style={styles.empty}>
            <AppText variant="emphasis">“{q}” için sonuç yok</AppText>
            <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>
              Sembolü (ör. THYAO) veya şirket adını kontrol et.
            </AppText>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 16, paddingRight: 8, paddingVertical: 8 },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingLeft: 12,
    paddingRight: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  input: { flex: 1, minWidth: 0, fontSize: 15 },
  clear: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  cancel: { height: 44, paddingHorizontal: 8, justifyContent: 'center' },
  recentHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 16,
    paddingRight: 8,
    paddingTop: 8,
    paddingBottom: 4,
  },
  headBtn: { height: 44, paddingHorizontal: 8, justifyContent: 'center' },
  resultsHead: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8, fontWeight: '500' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 24 },
});
