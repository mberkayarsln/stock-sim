import { Pressable, StyleSheet, View } from 'react-native';
import { ScrollView, Swipeable } from 'react-native-gesture-handler';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { formatNumber, currencySymbol } from '@/format/money';
import { useQuote, useRemoveWatchlist, useWatchlist } from '@/api/hooks';
import { InstrumentView } from '@/api/types';
import { useSymbolSubscription } from '@/ws/use-symbol-subscription';
import { useLivePrice } from '@/ws/price-store';
import { ListRowSkeleton } from '@/components/skeleton';
import { GuideTarget } from '@/guide/guide-target';
import { startsFromHoldings, useTaskGuide } from '@/guide/task-guide';
import { StockLogo } from '@/components/stock-logo';
import { useToast } from '@/components/toast';
import { Illustration } from '@/illustrations/themed-svg';
import { useTranslation } from 'react-i18next';

function WatchRow({ item, onRemove }: { item: InstrumentView; onRemove: (id: string) => void }) {
  const theme = useTheme();
  const c = theme.colors;
  const quote = useQuote(item.symbol);
  const { t } = useTranslation();
  const live = useLivePrice(item.symbol);
  const price = live?.price ?? quote.data?.price ?? null;

  return (
    <Swipeable
      renderRightActions={() => (
        <Pressable onPress={() => onRemove(item.id)} style={[styles.delete, { backgroundColor: c.down }]}>
          <AppText variant="bodyMedium" style={{ color: '#fff', fontWeight: '600' }}>{t('watchlist.remove')}</AppText>
        </Pressable>
      )}
    >
      <Pressable
        style={[styles.rowWrap, { backgroundColor: c.bg }]}
        onPress={() => router.push(`/(app)/instrument/${item.id}?symbol=${item.symbol}`)}
      >
        <StockLogo symbol={item.symbol} size={40} />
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
  const toast = useToast();
  const { t } = useTranslation();
  const items = watchlist.data ?? [];

  useSymbolSubscription(items.map((i) => i.symbol));

  const guide = useTaskGuide((s) => s.active);
  const watchlistGuide =
    !startsFromHoldings(guide) &&
    (guide?.type === 'VIEW_DETAIL' || guide?.type === 'ORDER_FILLED' || guide?.type === 'ORDER_PLACED');

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} hitSlop={6}>
          <Svg width={22} height={22} viewBox="0 0 20 20" fill="none" stroke={c.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M16 10H4M9 5l-5 5 5 5" />
          </Svg>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ paddingHorizontal: 16, paddingTop: 8, gap: 4 }}>
          <AppText style={styles.bigTitle}>{t('watchlist.title')}</AppText>
          <AppText variant="body" color="muted" tabular>{t('common.shares', { n: items.length, count: items.length })}</AppText>
        </View>

        <View style={{ marginTop: 20 }}>
          {watchlist.isLoading ? (
            <ListRowSkeleton count={5} />
          ) : items.length > 0 ? (
            items.map((item, index) => (
              <GuideTarget key={item.id} step="pickStock" when={watchlistGuide && index === 0} radius={0}>
                <WatchRow item={item} onRemove={(id) => remove.mutate(id, { onError: () => toast.show(t('watchlist.removeFailed')) })} />
              </GuideTarget>
            ))
          ) : (
            <View style={styles.empty}>
              <Illustration name="empty-watchlist" style={styles.emptyArt} />
              <AppText variant="emphasis">{t('watchlist.empty')}</AppText>
              <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>{t('watchlist.emptyDesc')}</AppText>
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
  rowInner: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 1 },
  delete: { width: 96, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 24 },
  emptyArt: { width: 140, marginBottom: 8 },
});
