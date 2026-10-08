import { useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ScrollView, Swipeable } from 'react-native-gesture-handler';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { formatNumber, currencySymbol } from '@/format/money';
import { useAddWatchlist, useInstrumentsBySymbols, usePositions, useQuotes, useRemoveWatchlist, useWatchlist } from '@/api/hooks';
import { InstrumentView } from '@/api/types';
import { POPULAR_SYMBOLS } from '@/api/config';
import { useSymbolSubscription } from '@/ws/use-symbol-subscription';
import { usePriceStore } from '@/ws/price-store';
import { ListRowSkeleton } from '@/components/skeleton';
import { GuideTarget } from '@/guide/guide-target';
import { startsFromHoldings, useTaskGuide } from '@/guide/task-guide';
import { StockLogo } from '@/components/stock-logo';
import { useTranslation } from 'react-i18next';
import { TipCard } from '@/components/tip-card';
import { useToast } from '@/components/toast';
import { successHaptic } from '@/haptics';

interface DiscoverRowProps {
  item: InstrumentView;
  price: string | null;
  watched: boolean;
  swipeEnabled: boolean;
  onToggleWatch: (item: InstrumentView, watched: boolean) => void;
}

function DiscoverRow({ item, price, watched, swipeEnabled, onToggleWatch }: DiscoverRowProps) {
  const c = useTheme().colors;
  const { t } = useTranslation();
  const swipeable = useRef<Swipeable>(null);

  function toggle() {
    swipeable.current?.close();
    onToggleWatch(item, watched);
  }

  return (
    <Swipeable
      ref={swipeable}
      enabled={swipeEnabled}
      overshootRight={false}
      renderRightActions={() => (
        <Pressable onPress={toggle} style={[styles.action, { backgroundColor: watched ? c.down : c.brand }]}>
          <AppText variant="bodyMedium" style={{ color: '#fff', fontWeight: '600' }}>
            {watched ? t('watchlist.remove') : `★ ${t('watchlist.add')}`}
          </AppText>
        </Pressable>
      )}
    >
      <Pressable
        style={[styles.row, { borderBottomColor: c.border, backgroundColor: c.bg }]}
        onPress={() => router.push(`/(app)/instrument/${item.id}?symbol=${item.symbol}`)}
      >
        <StockLogo symbol={item.symbol} size={36} />
        <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{item.symbol}</AppText>
            {watched ? <AppText variant="caption" style={{ color: c.brand }}>★</AppText> : null}
          </View>
          <AppText variant="caption" color="muted" numberOfLines={1}>{item.name}</AppText>
        </View>
        <AppText variant="bodyMedium" tabular style={{ fontWeight: '500' }}>
          {price ? `${currencySymbol(item.currency)}${formatNumber(price)}` : '—'}
        </AppText>
      </Pressable>
    </Swipeable>
  );
}

export default function DiscoverScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  const instruments = useInstrumentsBySymbols(POPULAR_SYMBOLS);
  const list = instruments.data ?? [];
  useSymbolSubscription(list.map((i) => i.symbol));

  const quotes = useQuotes(POPULAR_SYMBOLS);
  const livePrices = usePriceStore((s) => s.prices);
  const quoteMap = new Map((quotes.data ?? []).map((q) => [q.symbol.toUpperCase(), q.price]));
  const priceOf = (symbol: string) =>
    livePrices[symbol.toUpperCase()]?.price ?? quoteMap.get(symbol.toUpperCase()) ?? null;

  const ordered = POPULAR_SYMBOLS.map((s) => list.find((i) => i.symbol === s)).filter(Boolean) as typeof list;

  const guide = useTaskGuide((s) => s.active);
  const watchlist = useWatchlist();
  const watchedIds = new Set((watchlist.data ?? []).map((i) => i.id));
  const addWatch = useAddWatchlist();
  const removeWatch = useRemoveWatchlist();
  const toast = useToast();
  const positions = usePositions();
  const heldIds = new Set((positions.data ?? []).filter((p) => Number(p.quantity) > 0).map((p) => p.instrumentId));
  const pulseId =
    guide?.stepId === 'pickStock' && !startsFromHoldings(guide)
      ? ordered.find((s) =>
          guide.type === 'WATCH_ADD' ? !watchedIds.has(s.id) : guide.type === 'DIVERSIFY' ? !heldIds.has(s.id) : true,
        )?.id
      : undefined;

  function toggleWatch(item: InstrumentView, watched: boolean) {
    successHaptic();
    if (watched) {
      removeWatch.mutate(item.id, { onError: () => toast.show(t('watchlist.removeFailed')) });
    } else {
      addWatch.mutate(item, { onError: () => toast.show(t('watchlist.addFailed')) });
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ paddingHorizontal: 16, paddingTop: 8, gap: 16 }}>
          <AppText variant="title">{t('discover.title')}</AppText>
          <Pressable
            style={[styles.searchPill, { backgroundColor: c.surface, borderColor: c.border }]}
            onPress={() => router.push('/(app)/search')}
          >
            <Svg width={16} height={16} viewBox="0 0 20 20" fill="none" stroke={c.muted} strokeWidth={1.8}>
              <Circle cx={9} cy={9} r={6} />
              <Line x1={13.5} y1={13.5} x2={17} y2={17} />
            </Svg>
            <AppText variant="body" color="muted">{t('discover.search')}</AppText>
          </Pressable>
        </View>

        <TipCard screen="discover" style={{ marginHorizontal: 16, marginTop: 16 }} />

        <AppText variant="emphasis" style={styles.secTitle}>{t('discover.popular')}</AppText>

        {instruments.isLoading ? (
          <ListRowSkeleton count={8} />
        ) : (
          <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
            {ordered.map((s) => {
              const price = priceOf(s.symbol);
              return (
                <GuideTarget key={s.id} step="pickStock" when={s.id === pulseId} radius={0}>
                  <DiscoverRow
                    item={s}
                    price={price}
                    watched={watchedIds.has(s.id)}
                    swipeEnabled={!guide}
                    onToggleWatch={toggleWatch}
                  />
                </GuideTarget>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  searchPill: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1 },
  secTitle: { paddingHorizontal: 16, paddingTop: 28, paddingBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  action: { minWidth: 112, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
});
