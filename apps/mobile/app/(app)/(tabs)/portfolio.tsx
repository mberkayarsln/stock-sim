import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useConfig, usePortfolio, usePositions } from '@/api/hooks';
import { PositionView } from '@/api/types';
import { useTheme } from '@/theme/theme-provider';
import { useSymbolSubscription } from '@/ws/use-symbol-subscription';
import { useLivePrice } from '@/ws/price-store';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { SignedValue } from '@/components/signed-value';
import { formatMoney, formatNumber } from '@/format/money';

function Position({ pos }: { pos: PositionView }) {
  const theme = useTheme();
  const live = useLivePrice(pos.exchange, pos.symbol);
  const current = live?.price ?? pos.currentPrice;
  const marketValue =
    current != null ? Number(current) * Number(pos.quantity) : null;

  const anim = useRef(new Animated.Value(0)).current;
  const [flashColor, setFlashColor] = useState<string | null>(null);
  const prev = useRef<string | null>(null);
  useEffect(() => {
    if (prev.current !== null && current != null && current !== prev.current) {
      const up = Number(current) >= Number(prev.current);
      setFlashColor(up ? theme.colors.upFlash : theme.colors.downFlash);
      anim.setValue(1);
      Animated.timing(anim, { toValue: 0, duration: 500, useNativeDriver: false }).start();
    }
    prev.current = current;
  }, [current, anim, theme.colors.upFlash, theme.colors.downFlash]);
  const bg = flashColor
    ? anim.interpolate({ inputRange: [0, 1], outputRange: ['rgba(0,0,0,0)', flashColor] })
    : 'transparent';

  return (
    <Pressable
      style={[styles.pos, { borderTopColor: theme.colors.border }]}
      onPress={() => router.push(`/(app)/instrument/${pos.instrumentId}`)}
    >
      <View style={styles.posTop}>
        <View style={styles.posName}>
          <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>
            {pos.symbol}
          </AppText>
          <AppText variant="caption" color="muted" numberOfLines={1} style={{ flexShrink: 1 }}>
            {pos.name}
          </AppText>
        </View>
        <AppText variant="bodyMedium" tabular>
          {marketValue != null ? formatMoney(marketValue, pos.currency) : '—'}
        </AppText>
      </View>
      <View style={styles.grid}>
        <View style={styles.gcell}>
          <AppText variant="micro" color="muted">Adet</AppText>
          <AppText variant="caption" tabular>{formatNumber(pos.quantity, 0)}</AppText>
        </View>
        <View style={styles.gcell}>
          <AppText variant="micro" color="muted">Ort. maliyet</AppText>
          <AppText variant="caption" tabular>{formatMoney(pos.avgCost, pos.currency)}</AppText>
        </View>
        <View style={styles.gcell}>
          <AppText variant="micro" color="muted">Güncel</AppText>
          <Animated.View style={[styles.flashCell, { backgroundColor: bg }]}>
            <AppText variant="caption" tabular>
              {current != null ? formatMoney(current, pos.currency) : '—'}
            </AppText>
          </Animated.View>
        </View>
        <View style={[styles.gcell, { alignItems: 'flex-end' }]}>
          <AppText variant="micro" color="muted">K/Z</AppText>
          {pos.unrealizedPnl != null ? (
            <>
              <SignedValue value={pos.unrealizedPnl} currency={pos.currency} variant="caption" />
              <SignedValue value={pos.unrealizedPct ?? '0'} percent variant="micro" />
            </>
          ) : (
            <AppText variant="caption" color="muted">—</AppText>
          )}
        </View>
      </View>
    </Pressable>
  );
}

export default function PortfolioScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const portfolio = usePortfolio();
  const positions = usePositions();
  const config = useConfig();

  useSymbolSubscription(
    (positions.data ?? []).map((p) => ({ exchange: p.exchange, symbol: p.symbol })),
  );

  const s = portfolio.data?.byCurrency[0];
  const cur = s?.currency ?? 'USD';
  const list = positions.data ?? [];
  const loading = portfolio.isLoading || positions.isLoading;

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.bg }}
      contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 16 }}
      refreshControl={
        <RefreshControl
          refreshing={portfolio.isFetching || positions.isFetching}
          onRefresh={() => {
            portfolio.refetch();
            positions.refetch();
          }}
        />
      }
    >
      <View style={styles.header}>
        <AppText variant="title" style={{ letterSpacing: -0.24 }}>Portföy</AppText>
        <View style={[styles.pill, { backgroundColor: theme.colors.brandSubtle }]}>
          <AppText variant="caption" color="brandText" style={{ fontWeight: '500' }}>
            Sanal hesap
          </AppText>
        </View>
      </View>

      {loading || !s ? (
        <ActivityIndicator style={{ marginTop: 40 }} />
      ) : (
        <>
          <View style={styles.equityBlock}>
            <AppText variant="caption" color="muted">Toplam varlık</AppText>
            <AppText variant="display" tabular>{formatMoney(s.equity, cur)}</AppText>
            {(() => {
              const total = Number(s.unrealizedPnl) + Number(s.realizedPnl);
              const start = Number(config.data?.startingCash ?? '0');
              const pct = start > 0 ? (total / start) * 100 : 0;
              return (
                <View style={styles.pnlRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <SignedValue value={total} currency={cur} />
                    <AppText color="muted"> (</AppText>
                    <SignedValue value={pct} percent />
                    <AppText color="muted">)</AppText>
                  </View>
                  <AppText variant="caption" color="muted">başlangıçtan beri</AppText>
                </View>
              );
            })()}
          </View>

          <View style={styles.cards}>
            <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
              <AppText variant="caption" color="muted">Nakit</AppText>
              <AppText variant="emphasis" tabular style={{ fontWeight: '500' }}>{formatMoney(s.cash, cur)}</AppText>
            </View>
            <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
              <AppText variant="caption" color="muted">Yatırımlar</AppText>
              <AppText variant="emphasis" tabular style={{ fontWeight: '500' }}>{formatMoney(s.marketValue, cur)}</AppText>
            </View>
          </View>

          <View style={[styles.summary, { backgroundColor: theme.colors.surface }]}>
            <SummaryLine label="Bugün" value={s.todayPnl} currency={cur} border />
            <SummaryLine label="Gerçekleşmemiş K/Z" value={s.unrealizedPnl} currency={cur} border />
            <SummaryLine label="Gerçekleşmiş K/Z" value={s.realizedPnl} currency={cur} />
          </View>

          {!s.complete ? (
            <AppText variant="caption" color="muted" style={{ paddingHorizontal: 16, marginTop: 8 }}>
              {s.unvaluedCount} pozisyon değerlenemedi.
            </AppText>
          ) : null}

          <View style={styles.posHeader}>
            <AppText variant="section">Pozisyonlar</AppText>
            <AppText variant="caption" color="muted">{list.length} hisse</AppText>
          </View>

          {list.length === 0 ? (
            <View style={{ paddingHorizontal: 16, gap: 12 }}>
              <AppText variant="body" color="muted">Henüz pozisyonun yok.</AppText>
              <Button title="Takip listesine git" variant="secondary" onPress={() => router.push('/(app)/(tabs)/watchlist')} />
            </View>
          ) : (
            list.map((p) => <Position key={p.instrumentId} pos={p} />)
          )}
        </>
      )}
    </ScrollView>
  );
}

function SummaryLine({
  label,
  value,
  currency,
  border,
}: {
  label: string;
  value: string;
  currency: string;
  border?: boolean;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.sline,
        border ? { borderBottomWidth: 1, borderBottomColor: theme.colors.border } : null,
      ]}
    >
      <AppText variant="body" color="muted">{label}</AppText>
      <SignedValue value={value} currency={currency} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  pill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  equityBlock: { paddingHorizontal: 16, paddingTop: 24, paddingBottom: 16, gap: 4 },
  pnlRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cards: { flexDirection: 'row', gap: 8, paddingHorizontal: 16 },
  card: { flex: 1, borderRadius: 16, padding: 16, gap: 4 },
  summary: {
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 16,
    paddingHorizontal: 16,
  },
  sline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  posHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 8,
  },
  pos: { paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, gap: 10 },
  posTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  posName: { flexDirection: 'row', alignItems: 'baseline', gap: 8, minWidth: 0, flexShrink: 1 },
  grid: { flexDirection: 'row', gap: 8 },
  gcell: { flex: 1, gap: 2 },
  flashCell: { alignSelf: 'flex-start', paddingHorizontal: 4, marginLeft: -4, borderRadius: 4 },
});
