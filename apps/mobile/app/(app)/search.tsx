import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { useInstrumentSearch } from '@/api/hooks';
import { InstrumentView } from '@/api/types';
import { ListRowSkeleton } from '@/components/skeleton';
import { StockLogo } from '@/components/stock-logo';
import { Illustration } from '@/illustrations/themed-svg';
import { useTranslation } from 'react-i18next';

export default function SearchScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<InstrumentView[]>([]);
  const { t } = useTranslation();

  const q = query.trim();
  const hasQuery = q.length > 0;
  const search = useInstrumentSearch(q);
  const results = search.data ?? [];

  function open(item: InstrumentView) {
    setRecent((r) => [item, ...r.filter((x) => x.id !== item.id)].slice(0, 8));
    router.push(`/(app)/instrument/${item.id}?symbol=${item.symbol}`);
  }

  const rows = hasQuery ? results : recent;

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
            placeholder={t('search.placeholder')}
            placeholderTextColor={c.muted}
            autoCapitalize="characters"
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
          <AppText variant="bodyMedium" color="brandText">{t('common.cancel')}</AppText>
        </Pressable>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled">
        {!hasQuery && recent.length > 0 ? (
          <View style={styles.recentHead}>
            <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{t('search.recent')}</AppText>
            <Pressable onPress={() => setRecent([])} style={styles.headBtn}>
              <AppText variant="bodyMedium" color="brandText">{t('search.clear')}</AppText>
            </Pressable>
          </View>
        ) : null}

        {hasQuery && search.isLoading ? <ListRowSkeleton count={6} /> : null}

        {rows.length > 0 ? (
          <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
            {rows.map((s) => (
              <Pressable key={s.id} style={[styles.row, { borderBottomColor: c.border }]} onPress={() => open(s)}>
                <StockLogo symbol={s.symbol} size={36} />
                <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                  <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{s.symbol}</AppText>
                  <AppText variant="caption" color="muted" numberOfLines={1}>{s.name}</AppText>
                </View>
                <AppText variant="caption" color="muted">{s.exchange}</AppText>
              </Pressable>
            ))}
          </View>
        ) : null}

        {!hasQuery && recent.length === 0 ? (
          <View style={styles.empty}>
            <Illustration name="empty-search" style={styles.emptyArt} />
            <AppText variant="emphasis">{t('search.emptyTitle')}</AppText>
            <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>{t('search.emptyDesc')}</AppText>
          </View>
        ) : null}

        {hasQuery && !search.isLoading && results.length === 0 ? (
          <View style={styles.empty}>
            <Illustration name="empty-search" style={styles.emptyArt} />
            <AppText variant="emphasis" style={{ textAlign: 'center' }}>{t('search.noResults', { q })}</AppText>
            <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>{t('search.noResultsDesc')}</AppText>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 16, paddingRight: 8, paddingVertical: 8 },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingLeft: 12, paddingRight: 6, borderRadius: 12, borderWidth: 1 },
  input: { flex: 1, minWidth: 0, fontSize: 15 },
  clear: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  cancel: { height: 44, paddingHorizontal: 8, justifyContent: 'center' },
  recentHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 16, paddingRight: 8, paddingTop: 8, paddingBottom: 4 },
  headBtn: { height: 44, paddingHorizontal: 8, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 24 },
  emptyArt: { width: 140, marginBottom: 8 },
});
