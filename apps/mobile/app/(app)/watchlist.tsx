import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { ScrollView, Swipeable } from 'react-native-gesture-handler';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { formatNumber, currencySymbol } from '@/format/money';
import { useQuote, useRemoveWatchlist, useWatchlist } from '@/api/hooks';
import { InstrumentView } from '@/api/types';
import { useSymbolSubscription } from '@/ws/use-symbol-subscription';
import { useLivePrice } from '@/ws/price-store';
import { ListRowSkeleton } from '@/components/skeleton';

function WatchRow({ item, onRemove }: { item: InstrumentView; onRemove: (id: string) => void }) {
  const theme = useTheme();
  const c = theme.colors;
  const quote = useQuote(item.symbol);
  const live = useLivePrice(item.symbol);
  const price = live?.price ?? quote.data?.price ?? null;

  return (
    <Swipeable
      renderRightActions={() => (
        <Pressable onPress={() => onRemove(item.id)} style={[styles.delete, { backgroundColor: c.down }]}>
          <AppText variant="bodyMedium" style={{ color: '#fff', fontWeight: '600' }}>Kaldır</AppText>
        </Pressable>
      )}
    >
      <Pressable
        style={[styles.rowWrap, { backgroundColor: c.bg }]}
        onPress={() => router.push(`/(app)/instrument/${item.id}?symbol=${item.symbol}`)}
      >
        <View style={[styles.mono, { backgroundColor: c.surface, borderColor: c.border }]}>
          <AppText variant="micro" color="muted" style={{ fontWeight: '600' }}>{item.symbol.slice(0, 4)}</AppText>
        </View>
        <View style={[styles.rowInner, { borderBottomColor: c.border }]}>
          <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
            <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{item.symbol}</AppText>
            <AppText variant="caption" color="muted" numberOfLines={1}>{item.name}</AppText>
          </View>
          <AppText variant="bodyMedium" tabular style={{ fontWeight: '500' }}>
            {price ? `${currencySymbol(item.currency)}${formatNumber(price)}` : '—'}
          </AppText>
        </View>
      </Pressable>
    </Swipeable>
  );
}

export default function WatchlistScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const watchlist = useWatchlist();
  const remove = useRemoveWatchlist();
  const items = watchlist.data ?? [];

  useSymbolSubscription(items.map((i) => i.symbol));

  function openMenu() {
    if (items.length === 0) {
      return;
    }
    Alert.alert(
      'Takip listesi',
      'Listedeki tüm hisseler kaldırılsın mı?',
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Tümünü kaldır', style: 'destructive', onPress: () => items.forEach((i) => remove.mutate(i.id)) },
      ],
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} hitSlop={6}>
          <Svg width={22} height={22} viewBox="0 0 20 20" fill="none" stroke={c.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M16 10H4M9 5l-5 5 5 5" />
          </Svg>
        </Pressable>
        <Pressable style={styles.iconBtn} hitSlop={6} onPress={openMenu}>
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
          <AppText variant="body" color="muted" tabular>{items.length} hisse</AppText>
        </View>

        <View style={{ marginTop: 20 }}>
          {watchlist.isLoading ? (
            <ListRowSkeleton count={5} />
          ) : items.length > 0 ? (
            items.map((item) => (
              <WatchRow key={item.id} item={item} onRemove={(id) => remove.mutate(id)} />
            ))
          ) : (
            <View style={styles.empty}>
              <AppText variant="emphasis">Listen boş</AppText>
              <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>Keşfet'ten hisse bulup takip etmeye başla.</AppText>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, paddingTop: 4 },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  bigTitle: { fontSize: 28, fontWeight: '600', letterSpacing: -0.28 },
  rowWrap: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16 },
  mono: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  rowInner: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 1 },
  delete: { width: 96, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 24 },
});
