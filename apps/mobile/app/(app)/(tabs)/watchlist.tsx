import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRemoveWatchlist, useWatchlist } from '@/api/hooks';
import { WatchlistItemView } from '@/api/types';
import { useSymbolSubscription } from '@/ws/use-symbol-subscription';
import { useLivePrice } from '@/ws/price-store';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { SignedValue } from '@/components/signed-value';
import { formatMoney } from '@/format/money';

function Row({
  item,
  showAmount,
  onToggle,
  onRemove,
}: {
  item: WatchlistItemView;
  showAmount: boolean;
  onToggle: () => void;
  onRemove: (id: string) => void;
}) {
  const theme = useTheme();
  const live = useLivePrice(item.exchange, item.symbol);
  const price = live?.price ?? item.lastPrice;

  const anim = useRef(new Animated.Value(0)).current;
  const [flashColor, setFlashColor] = useState<string | null>(null);
  const prev = useRef<string | null>(null);

  useEffect(() => {
    if (prev.current !== null && price !== null && price !== prev.current) {
      const up = Number(price) >= Number(prev.current);
      setFlashColor(up ? theme.colors.upFlash : theme.colors.downFlash);
      anim.setValue(1);
      Animated.timing(anim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: false,
      }).start();
    }
    prev.current = price;
  }, [price, anim, theme.colors.upFlash, theme.colors.downFlash]);

  const bg = flashColor
    ? anim.interpolate({
        inputRange: [0, 1],
        outputRange: ['rgba(0,0,0,0)', flashColor],
      })
    : 'transparent';

  return (
    <Pressable
      style={[styles.row, { borderBottomColor: theme.colors.border }]}
      onPress={() => router.push(`/(app)/instrument/${item.id}`)}
    >
      <View style={{ minWidth: 0, flexShrink: 1 }}>
        <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>
          {item.symbol}
        </AppText>
        <AppText variant="caption" color="muted" numberOfLines={1}>
          {item.name}
        </AppText>
      </View>

      <Pressable onPress={onToggle} style={styles.priceCol}>
        <Animated.View style={[styles.priceWrap, { backgroundColor: bg }]}>
          <AppText variant="bodyMedium" tabular>
            {price !== null ? formatMoney(price, item.currency) : '—'}
          </AppText>
        </Animated.View>
        {item.changePercent != null ? (
          <SignedValue
            value={
              showAmount && item.change != null
                ? item.change
                : item.changePercent
            }
            currency={showAmount ? item.currency : undefined}
            percent={!showAmount}
            variant="caption"
          />
        ) : (
          <AppText variant="caption" color="muted" tabular>
            —
          </AppText>
        )}
      </Pressable>
    </Pressable>
  );
}

export default function WatchlistScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { data: items = [], isLoading } = useWatchlist();
  const remove = useRemoveWatchlist();

  useSymbolSubscription(
    items.map((i) => ({ exchange: i.exchange, symbol: i.symbol })),
  );

  const [query, setQuery] = useState('');
  const changeDisplay = useSettings((s) => s.changeDisplay);
  const toggleChangeDisplay = useSettings((s) => s.toggleChangeDisplay);
  const showAmount = changeDisplay === 'amount';

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR');
    if (!q) return items;
    return items.filter(
      (i) =>
        i.symbol.toLocaleLowerCase('tr-TR').includes(q) ||
        i.name.toLocaleLowerCase('tr-TR').includes(q),
    );
  }, [items, query]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg, paddingTop: insets.top }}>
      <View style={styles.headerBlock}>
        <View style={styles.titleRow}>
          <AppText variant="title" style={{ letterSpacing: -0.24 }}>
            Takip listesi
          </AppText>
          <Pressable
            style={[styles.addBtn, { borderColor: theme.colors.border }]}
            onPress={() => router.push('/(app)/symbol-search')}
          >
            <AppText style={{ fontSize: 22, fontWeight: '500', color: theme.colors.brand, lineHeight: 24 }}>
              +
            </AppText>
          </Pressable>
        </View>
        <View
          style={[
            styles.search,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          ]}
        >
          <Svg width={16} height={16} viewBox="0 0 16 16" fill="none" stroke={theme.colors.muted} strokeWidth={1.6}>
            <Circle cx="7" cy="7" r="5" />
            <Line x1="11" y1="11" x2="14.5" y2="14.5" />
          </Svg>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Sembol veya şirket ara"
            placeholderTextColor={theme.colors.muted}
            autoCapitalize="characters"
            style={[styles.searchInput, { color: theme.colors.text }]}
          />
        </View>
      </View>

      <View style={[styles.colHeader, { borderBottomColor: theme.colors.border }]}>
        <AppText variant="caption" color="muted">Sembol</AppText>
        <AppText variant="caption" color="muted">Fiyat</AppText>
      </View>

      {isLoading ? (
        <ActivityIndicator style={{ marginTop: 24 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(i) => i.id}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Row
              item={item}
              showAmount={showAmount}
              onToggle={toggleChangeDisplay}
              onRemove={(id) => remove.mutate(id)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <AppText variant="emphasis">
                {query.trim() ? `“${query.trim()}” listende yok` : 'Watchlist boş'}
              </AppText>
              <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>
                Tüm sembollerde ara ve takip listene ekle.
              </AppText>
              <Button title="Sembol ara ve ekle" onPress={() => router.push('/(app)/symbol-search')} />
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  headerBlock: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, gap: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: { flex: 1, minWidth: 0, fontSize: 15 },
  colHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 8,
    borderBottomWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  priceCol: { alignItems: 'flex-end', gap: 2, flex: 0 },
  priceWrap: {
    paddingVertical: 1,
    paddingHorizontal: 6,
    marginRight: -6,
    borderRadius: 6,
  },
  empty: { alignItems: 'center', gap: 12, paddingVertical: 40, paddingHorizontal: 24 },
});
