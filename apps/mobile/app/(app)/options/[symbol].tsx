import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { Skeleton } from '@/components/skeleton';
import { SegmentControl } from '@/components/segment-control';
import { MarketClosedCard } from '@/components/market-closed-card';
import { useOptionChain, useOptionExpirations } from '@/api/hooks';
import { OptionChainRowView, OptionKind } from '@/api/types';
import { formatNumber } from '@/format/money';
import { expirationLabel } from '@/format/option';
import { useSymbolSubscription } from '@/ws/use-symbol-subscription';
import { useLivePrice, usePriceStore } from '@/ws/price-store';
import { withLiveQuote } from '@/options/live-quote';

const ROW_HEIGHT = 56;
const PRICE_ROW_HEIGHT = 36;

type ChainItem = { kind: 'row'; row: OptionChainRowView; itm: boolean } | { kind: 'price'; price: string };

const usd = (value: string | null) => (value === null ? '—' : `$${formatNumber(value)}`);

export default function OptionChainScreen() {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { symbol: raw } = useLocalSearchParams<{ symbol: string }>();
  const symbol = (raw ?? '').toUpperCase();
  const expirations = useOptionExpirations(symbol);
  const [expiration, setExpiration] = useState<string | undefined>();
  const [side, setSide] = useState<OptionKind>('CALL');

  useEffect(() => {
    if (!expiration && expirations.data?.length) setExpiration(expirations.data[0]);
  }, [expiration, expirations.data]);

  const chain = useOptionChain(symbol, expiration, side);
  const liveUnderlying = useLivePrice(symbol);
  const liveOptions = usePriceStore((s) => s.options);
  useSymbolSubscription(symbol ? [symbol, ...(chain.data?.rows ?? []).map((r) => r.symbol)] : []);

  const items = useMemo<ChainItem[]>(() => {
    const data = chain.data;
    if (!data) return [];
    const underlyingPrice = liveUnderlying?.price ?? data.underlyingPrice;
    const price = underlyingPrice ? Number(underlyingPrice) : null;
    const rows = data.rows.map((r) => withLiveQuote(r, liveOptions[r.symbol.toUpperCase()])).sort((a, b) => Number(b.strike) - Number(a.strike));
    const out: ChainItem[] = [];
    let placed = price === null;
    for (const row of rows) {
      const strike = Number(row.strike);
      if (!placed && price !== null && strike < price) {
        out.push({ kind: 'price', price: underlyingPrice! });
        placed = true;
      }
      const itm = price !== null && (side === 'CALL' ? strike < price : strike > price);
      out.push({ kind: 'row', row, itm });
    }
    if (!placed && underlyingPrice) out.push({ kind: 'price', price: underlyingPrice });
    return out;
  }, [chain.data, side, liveUnderlying, liveOptions]);

  const listRef = useRef<FlatList<ChainItem>>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const scrollKey = `${expiration}:${side}`;
  const dragged = useRef<string | null>(null);
  const applied = useRef<{ key: string; offset: number } | null>(null);

  useEffect(() => {
    if (!chain.data || items.length === 0 || !headerHeight || !viewportHeight || !contentHeight) return;
    if (dragged.current === scrollKey) return;
    const index = items.findIndex((item) => item.kind === 'price');
    if (index < 0) return;
    const visible = viewportHeight - headerHeight;
    const target = index * ROW_HEIGHT + PRICE_ROW_HEIGHT / 2 - visible / 2;
    const offset = Math.round(Math.max(0, Math.min(target, contentHeight - viewportHeight)));
    if (applied.current?.key === scrollKey && applied.current.offset === offset) return;
    applied.current = { key: scrollKey, offset };
    listRef.current?.scrollToOffset({ offset, animated: false });
  }, [chain.data, items, scrollKey, headerHeight, viewportHeight, contentHeight]);

  const noExpirations = expirations.isSuccess && expirations.data.length === 0;
  const loading = expirations.isLoading || (!!expiration && chain.isLoading);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.nav}>
        <Pressable onPress={() => router.back()} hitSlop={8} style={styles.back} accessibilityLabel={t('common.back')}>
          <Svg width={22} height={22} viewBox="0 0 20 20" fill="none" stroke={c.text} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M12.5 4l-6 6 6 6" />
          </Svg>
        </Pressable>
        <AppText variant="emphasis">{t('options.chainTitle', { symbol })}</AppText>
        <View style={{ width: 44 }} />
      </View>

      {noExpirations ? (
        <View style={styles.empty}>
          <AppText variant="emphasis" style={{ textAlign: 'center' }}>{t('options.emptyTitle')}</AppText>
          <AppText variant="body" color="muted" style={{ textAlign: 'center', lineHeight: 22 }}>{t('options.emptyBody')}</AppText>
          <Pressable style={[styles.outline, { borderColor: c.border }]} onPress={() => router.back()}>
            <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{t('options.backToStock')}</AppText>
          </Pressable>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          onLayout={(e) => setViewportHeight(e.nativeEvent.layout.height)}
          onContentSizeChange={(_, height) => setContentHeight(height)}
          onScrollBeginDrag={() => {
            dragged.current = scrollKey;
          }}
          initialNumToRender={40}
          data={loading ? [] : items}
          keyExtractor={(item) => (item.kind === 'row' ? item.row.symbol : 'price')}
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          stickyHeaderIndices={[0]}
          ListHeaderComponent={
            <View style={{ backgroundColor: c.bg }}>
              <View onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {expirations.isLoading
                  ? [0, 1, 2, 3].map((i) => <Skeleton key={i} width={72} height={36} radius={8} />)
                  : (expirations.data ?? []).map((exp) => {
                      const active = exp === expiration;
                      return (
                        <Pressable
                          key={exp}
                          onPress={() => setExpiration(exp)}
                          style={[styles.chip, { backgroundColor: active ? c.surface : 'transparent', borderColor: active ? c.surface : c.border }]}
                        >
                          <AppText variant="body" style={{ fontWeight: active ? '600' : '400' }}>{expirationLabel(exp)}</AppText>
                        </Pressable>
                      );
                    })}
              </ScrollView>
              <View style={{ paddingHorizontal: 16 }}>
                <SegmentControl
                  height={36}
                  value={side}
                  onChange={setSide}
                  options={[
                    { label: 'Call', value: 'CALL' },
                    { label: 'Put', value: 'PUT' },
                  ]}
                />
              </View>
              <MarketClosedCard style={{ marginHorizontal: 16, marginTop: 12 }} />
              <View style={styles.noteRow}>
                <AppText variant="caption" color="muted" style={{ flex: 1 }}>{t('options.indicativeNote')}</AppText>
                <View style={[styles.swatch, { backgroundColor: c.itm, borderColor: c.brandSubtle }]} />
                <AppText variant="caption" color="muted">{t('options.inTheMoney')}</AppText>
              </View>
              <View style={[styles.row, styles.headRow, { borderBottomColor: c.border }]}>
                <AppText variant="caption" color="muted" style={styles.colStrike}>{t('options.strike')}</AppText>
                <AppText variant="caption" color="muted" style={styles.col}>{t('options.bid')}</AppText>
                <AppText variant="caption" color="muted" style={styles.col}>{t('options.ask')}</AppText>
                <AppText variant="caption" color="muted" style={styles.col}>{t('options.last')}</AppText>
                <View style={styles.colChevron} />
              </View>
              </View>
              {loading ? <ChainSkeleton /> : null}
            </View>
          }
          renderItem={({ item }) =>
            item.kind === 'price' ? (
              <View style={[styles.priceRow, { backgroundColor: c.surface }]}>
                <AppText variant="caption" color="muted" tabular>
                  {t('options.underlyingPrice', { symbol })} •{' '}
                  <AppText variant="caption" tabular style={{ fontWeight: '600', color: c.text }}>{usd(item.price)}</AppText>
                </AppText>
              </View>
            ) : (
              <Pressable
                onPress={() => router.push(`/(app)/options/contract/${item.row.symbol}`)}
                style={[styles.row, { borderBottomColor: c.border, backgroundColor: item.itm ? c.itm : 'transparent' }]}
              >
                <AppText variant="body" tabular style={[styles.colStrike, { fontWeight: '500' }]}>{usd(item.row.strike)}</AppText>
                <AppText variant="body" tabular style={[styles.col, { color: c.up }]}>{usd(item.row.bid)}</AppText>
                <AppText variant="body" tabular style={[styles.col, { color: c.down }]}>{usd(item.row.ask)}</AppText>
                <AppText variant="body" tabular style={styles.col}>{usd(item.row.last)}</AppText>
                <View style={styles.colChevron}>
                  <Svg width={14} height={14} viewBox="0 0 20 20" fill="none" stroke={c.muted} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M7.5 4l6 6-6 6" />
                  </Svg>
                </View>
              </Pressable>
            )
          }
        />
      )}
    </View>
  );
}

function ChainSkeleton() {
  const { colors: c } = useTheme();
  return (
    <View>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <View key={i} style={[styles.row, { borderBottomColor: c.border }]}>
          <View style={styles.colStrike}><Skeleton width={52} height={13} /></View>
          <View style={styles.col}><Skeleton width={44} height={13} /></View>
          <View style={styles.col}><Skeleton width={44} height={13} /></View>
          <View style={styles.col}><Skeleton width={44} height={13} /></View>
          <View style={styles.colChevron} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  chips: { gap: 8, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  chip: { height: 36, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, justifyContent: 'center' },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  swatch: { width: 12, height: 12, borderRadius: 3, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', height: ROW_HEIGHT, paddingHorizontal: 16, borderBottomWidth: 1 },
  headRow: { height: 36 },
  colStrike: { flex: 1.15 },
  col: { flex: 1, textAlign: 'right' },
  colChevron: { width: 20, alignItems: 'flex-end' },
  priceRow: { height: PRICE_ROW_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 32 },
  outline: { height: 44, paddingHorizontal: 20, borderRadius: 12, borderWidth: 1, justifyContent: 'center', marginTop: 8 },
});
