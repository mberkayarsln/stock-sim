import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  useAddWatchlist,
  useCandles,
  useInstrument,
  usePositions,
  useRemoveWatchlist,
  useWatchlist,
} from '@/api/hooks';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { SignedValue } from '@/components/signed-value';
import { PriceChart, ChartType } from '@/components/price-chart';
import { formatMoney, formatNumber } from '@/format/money';
import { PERIOD_LABEL, Timeframe, TIMEFRAMES } from '@/format/timeframe';

export default function InstrumentDetail() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  const instrument = useInstrument(id);
  const [timeframe, setTimeframe] = useState<Timeframe>('1G');
  const [chartType, setChartType] = useState<ChartType>('candle');
  const candlesQ = useCandles(id, timeframe);

  const watchlist = useWatchlist();
  const add = useAddWatchlist();
  const remove = useRemoveWatchlist();
  const watched = (watchlist.data ?? []).some((i) => i.id === id);

  const positions = usePositions();
  const positionQty = Number(
    (positions.data ?? []).find((p) => p.instrumentId === id)?.quantity ?? '0',
  );

  const item = instrument.data;
  const candles = candlesQ.data ?? [];
  const last = candles[candles.length - 1];
  const first = candles[0];

  const periodChange =
    first && last ? Number(last.c) - Number(first.c) : null;
  const periodPct =
    first && last && Number(first.c) !== 0
      ? ((Number(last.c) - Number(first.c)) / Number(first.c)) * 100
      : null;

  const dayLow = candles.length ? Math.min(...candles.map((k) => Number(k.l))) : null;
  const dayHigh = candles.length ? Math.max(...candles.map((k) => Number(k.h))) : null;
  const volume = candles.reduce((s, k) => s + Number(k.v), 0);
  const cur = item?.currency ?? 'USD';

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.iconBtn}>
          <AppText style={{ fontSize: 30, color: c.text, lineHeight: 32 }}>‹</AppText>
        </Pressable>
        <Pressable
          hitSlop={12}
          style={styles.iconBtn}
          onPress={() => (watched ? remove.mutate(id) : add.mutate(id))}
        >
          <AppText style={{ fontSize: 22, color: c.brand, lineHeight: 24 }}>
            {watched ? '★' : '☆'}
          </AppText>
        </Pressable>
      </View>

      {instrument.isLoading || !item ? (
        <ActivityIndicator style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 8 }}>
          <View style={{ paddingHorizontal: 16, gap: 4 }}>
            <View style={styles.symRow}>
              <AppText variant="section">{item.symbol}</AppText>
              <View style={[styles.pill, { backgroundColor: c.surface }]}>
                <AppText variant="micro" color="muted">{item.exchange}</AppText>
              </View>
            </View>
            <AppText variant="body" color="muted" numberOfLines={1}>{item.name}</AppText>
            <AppText variant="display" tabular style={{ marginTop: 8 }}>
              {item.lastPrice ? formatMoney(item.lastPrice, cur) : '—'}
            </AppText>
            <View style={styles.chgRow}>
              {periodChange != null ? (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <SignedValue value={periodChange} currency={cur} />
                  <AppText color="muted"> (</AppText>
                  <SignedValue value={periodPct ?? 0} percent />
                  <AppText color="muted">)</AppText>
                </View>
              ) : (
                <AppText color="muted">—</AppText>
              )}
              <AppText variant="caption" color="muted"> {PERIOD_LABEL[timeframe]}</AppText>
            </View>
          </View>

          {last ? (
            <View style={styles.ohlc}>
              <AppText variant="caption" color="muted" tabular>
                {ohlcTime(last.t, timeframe)}
              </AppText>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <OhlcCell label="A" value={formatNumber(last.o)} />
                <OhlcCell label="Y" value={formatNumber(last.h)} />
                <OhlcCell label="D" value={formatNumber(last.l)} />
                <View style={{ flexDirection: 'row', gap: 3 }}>
                  <AppText variant="caption" color="muted">K</AppText>
                  <AppText
                    variant="caption"
                    tabular
                    style={{
                      fontWeight: '500',
                      color: Number(last.c) >= Number(last.o) ? c.up : c.down,
                    }}
                  >
                    {formatNumber(last.c)}
                  </AppText>
                </View>
              </View>
            </View>
          ) : null}

          <View style={{ marginHorizontal: 16, borderBottomWidth: 1, borderBottomColor: c.border }}>
            {candlesQ.isLoading ? (
              <View style={{ height: 220, alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator />
              </View>
            ) : (
              <PriceChart candles={candles} type={chartType} />
            )}
          </View>

          <View style={[styles.tabs, { backgroundColor: c.surface }]}>
            {TIMEFRAMES.map((tf) => {
              const active = tf === timeframe;
              return (
                <Pressable
                  key={tf}
                  onPress={() => setTimeframe(tf)}
                  style={[styles.tab, active ? { backgroundColor: c.brandSubtle } : null]}
                >
                  <AppText
                    variant="caption"
                    style={{ fontWeight: '600', color: active ? c.brandText : c.muted }}
                  >
                    {tf}
                  </AppText>
                </Pressable>
              );
            })}
            <Pressable
              onPress={() => setChartType((t) => (t === 'candle' ? 'line' : 'candle'))}
              style={[styles.typeBtn, { borderLeftColor: c.border }]}
            >
              <AppText variant="caption" color="muted">
                {chartType === 'candle' ? '∿' : '▮'}
              </AppText>
            </Pressable>
          </View>

          <View style={styles.stats}>
            <Stat label="Günlük aralık" value={dayLow != null ? `${formatMoney(dayLow, cur)} – ${formatMoney(dayHigh!, cur)}` : '—'} />
            <Stat label="Hacim" value={volume > 0 ? formatVolume(volume) : '—'} />
            <Stat label="52 hafta aralığı" value="—" />
            {positionQty > 0 ? (
              <Stat label="Portföyünde" value={`${formatNumber(positionQty, 0)} adet`} />
            ) : (
              <View style={{ flex: 1 }} />
            )}
          </View>
        </ScrollView>
      )}

      {item ? (
        <View style={[styles.actions, { borderTopColor: c.border }]}>
          <Pressable
            style={[styles.actionBtn, { borderColor: c.border, opacity: positionQty <= 0 ? 0.4 : 1 }]}
            disabled={positionQty <= 0}
            onPress={() => router.push(`/(app)/order/${id}?side=SELL`)}
          >
            <AppText variant="emphasis">Sat</AppText>
          </Pressable>
          <Pressable
            style={[styles.actionBtn, { backgroundColor: c.brand, borderColor: c.brand }]}
            onPress={() => router.push(`/(app)/order/${id}?side=BUY`)}
          >
            <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>Al</AppText>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function OhlcCell({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 3 }}>
      <AppText variant="caption" color="muted">{label}</AppText>
      <AppText variant="caption" tabular>{value}</AppText>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <AppText variant="caption" color="muted">{label}</AppText>
      <AppText variant="bodyMedium" tabular style={{ fontWeight: '400' }}>{value}</AppText>
    </View>
  );
}

function ohlcTime(iso: string, tf: Timeframe): string {
  const d = new Date(iso);
  if (tf === '1G' || tf === '1H') {
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatVolume(v: number): string {
  if (v >= 1e9) return `${formatNumber(v / 1e9)} Mr`;
  if (v >= 1e6) return `${formatNumber(v / 1e6)} M`;
  if (v >= 1e3) return `${formatNumber(v / 1e3)} B`;
  return formatNumber(v, 0);
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  symRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  chgRow: { flexDirection: 'row', alignItems: 'center' },
  ohlc: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tabs: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  tab: { flex: 1, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  typeBtn: {
    width: 36,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderLeftWidth: 1,
  },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: 16,
    marginTop: 24,
    rowGap: 16,
  },
  stat: { width: '50%', gap: 2, paddingRight: 12 },
  actions: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 28,
    borderTopWidth: 1,
  },
  actionBtn: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
