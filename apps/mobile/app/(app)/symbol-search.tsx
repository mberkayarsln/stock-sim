import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { router } from 'expo-router';
import {
  useAddWatchlist,
  useInstrumentSearch,
  useRemoveWatchlist,
  useWatchlist,
} from '@/api/hooks';
import { InstrumentView } from '@/api/types';
import { useDebounced } from '@/hooks/use-debounced';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';

export default function SymbolSearch() {
  const theme = useTheme();
  const c = theme.colors;
  const [query, setQuery] = useState('');
  const debounced = useDebounced(query, 300);
  const search = useInstrumentSearch(debounced);
  const watchlist = useWatchlist();
  const add = useAddWatchlist();
  const remove = useRemoveWatchlist();

  const watched = new Set((watchlist.data ?? []).map((i) => i.id));
  const hasQuery = debounced.trim().length > 0;
  const results = hasQuery ? search.data ?? [] : [];

  function toggle(item: InstrumentView) {
    if (watched.has(item.id)) remove.mutate(item.id);
    else add.mutate(item.id);
  }

  return (
    <View style={[styles.sheet, { backgroundColor: c.bg }]}>
      <View style={styles.handleWrap}>
        <View style={[styles.handle, { backgroundColor: c.border }]} />
      </View>

      <View style={styles.headerRow}>
        <View>
          <AppText variant="section">Sembol ekle</AppText>
          <AppText variant="caption" color="muted" tabular>
            {(watchlist.data ?? []).length} sembol takipte
          </AppText>
        </View>
        <Pressable onPress={() => router.back()} hitSlop={8} style={styles.doneBtn}>
          <AppText variant="emphasis" color="brandText">Bitti</AppText>
        </Pressable>
      </View>

      <View style={styles.searchWrap}>
        <View style={[styles.search, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Svg width={16} height={16} viewBox="0 0 16 16" fill="none" stroke={c.muted} strokeWidth={1.6}>
            <Circle cx="7" cy="7" r="5" />
            <Line x1="11" y1="11" x2="14.5" y2="14.5" />
          </Svg>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Sembol veya şirket ara"
            placeholderTextColor={c.muted}
            autoCapitalize="characters"
            autoFocus
            style={[styles.input, { color: c.text }]}
          />
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery('')} style={styles.clear} hitSlop={6}>
              <AppText style={{ fontSize: 18, color: c.muted, lineHeight: 20 }}>×</AppText>
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={[styles.heading, { borderBottomColor: c.border }]}>
        <AppText variant="caption" color="muted" style={{ fontWeight: '500' }}>
          {hasQuery ? 'Sonuçlar' : 'Sembol ara'}
        </AppText>
      </View>

      {hasQuery && search.isLoading ? (
        <ActivityIndicator style={{ marginTop: 24 }} />
      ) : (
        <FlatList
          data={results}
          keyExtractor={(i) => i.id}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const isOn = watched.has(item.id);
            return (
              <View style={[styles.row, { borderBottomColor: c.border }]}>
                <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                  <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{item.symbol}</AppText>
                  <AppText variant="caption" color="muted" numberOfLines={1}>{item.name}</AppText>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <AppText variant="bodyMedium" color="muted" tabular>—</AppText>
                </View>
                <Pressable onPress={() => toggle(item)} style={styles.toggleWrap}>
                  <View
                    style={[
                      styles.toggle,
                      isOn
                        ? { borderColor: c.brand, backgroundColor: c.brandSubtle }
                        : { borderColor: c.border, backgroundColor: 'transparent' },
                    ]}
                  >
                    <AppText
                      variant="bodyMedium"
                      style={{ fontWeight: '600', color: isOn ? c.brandText : c.text }}
                    >
                      {isOn ? 'Ekli' : 'Ekle'}
                    </AppText>
                  </View>
                </Pressable>
              </View>
            );
          }}
          ListEmptyComponent={
            hasQuery ? (
              <View style={styles.empty}>
                <AppText variant="emphasis">“{debounced.trim()}” için sonuç yok</AppText>
                <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>
                  Sembolü veya şirket adını kontrol et.
                </AppText>
              </View>
            ) : null
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, borderTopLeftRadius: 12, borderTopRightRadius: 12 },
  handleWrap: { alignItems: 'center', paddingTop: 6 },
  handle: { width: 36, height: 5, borderRadius: 3 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 16,
    paddingRight: 8,
    paddingTop: 4,
  },
  doneBtn: { height: 44, paddingHorizontal: 8, justifyContent: 'center' },
  searchWrap: { paddingHorizontal: 16, paddingVertical: 12 },
  search: {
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
  heading: { paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  toggleWrap: { width: 88, height: 44, alignItems: 'center', justifyContent: 'center' },
  toggle: {
    width: 88,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 24 },
});
