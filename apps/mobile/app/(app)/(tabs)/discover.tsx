import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { formatNumber, currencySymbol } from '@/format/money';
import { useInstrumentSearch, useQuote } from '@/api/hooks';
import { POPULAR_SYMBOLS } from '@/api/config';
import { useSymbolSubscription } from '@/ws/use-symbol-subscription';
import { useLivePrice } from '@/ws/price-store';

function DiscoverRow({ symbol }: { symbol: string }) {
  const theme = useTheme();
  const c = theme.colors;
  const search = useInstrumentSearch(symbol);
  const instrument = (search.data ?? []).find((i) => i.symbol === symbol) ?? (search.data ?? [])[0];
  const quote = useQuote(symbol);
  const live = useLivePrice(symbol);
  const price = live?.price ?? quote.data?.price ?? null;

  if (!instrument) {
    return null;
  }

  return (
    <Pressable
      style={[styles.row, { borderBottomColor: c.border }]}
      onPress={() => router.push(`/(app)/instrument/${instrument.id}`)}
    >
      <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
        <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{instrument.symbol}</AppText>
        <AppText variant="caption" color="muted" numberOfLines={1}>{instrument.name}</AppText>
      </View>
      <AppText variant="bodyMedium" tabular style={{ fontWeight: '500' }}>
        {price ? `${currencySymbol(instrument.currency)}${formatNumber(price)}` : '—'}
      </AppText>
    </Pressable>
  );
}

export default function DiscoverScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  useSymbolSubscription(POPULAR_SYMBOLS);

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

        <AppText variant="emphasis" style={styles.secTitle}>Popüler</AppText>
        <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
          {POPULAR_SYMBOLS.map((symbol) => (
            <DiscoverRow key={symbol} symbol={symbol} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  searchPill: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1 },
  secTitle: { paddingHorizontal: 16, paddingTop: 28, paddingBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
});
