import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { PriceChart, ChartType } from '@/components/price-chart';
import { MarketClosedCard } from '@/components/market-closed-card';
import { OptionsToggleBar } from '@/options/options-toggle-bar';
import { applyTick } from '@/format/live-candles';
import { CandleView } from '@/api/types';
import { isOccSymbol } from '@/format/option';
import { formatNumber, currencySymbol, pct } from '@/format/money';
import { i18n } from '@/i18n';
import { useTranslation } from 'react-i18next';
import { periodLabel, Timeframe, TIMEFRAMES, timeframeLabel } from '@/format/timeframe';
import {
  useAddWatchlist,
  useCandles,
  useInstrument,
  usePositions,
  usePrefetchCandles,
  useQuote,
  useRemoveWatchlist,
  useWatchlist,
  usePriceAlerts,
} from '@/api/hooks';
import { useSymbolSubscription } from '@/ws/use-symbol-subscription';
import { useLivePrice } from '@/ws/price-store';
import { Skeleton } from '@/components/skeleton';
import { ChartSkeleton } from '@/components/chart-skeleton';
import { StockLogo } from '@/components/stock-logo';
import { InsightCard } from '@/components/insight-card';
import { TipCard } from '@/components/tip-card';
import { GuideTarget } from '@/guide/guide-target';
import { isOrderTask, useTaskGuide } from '@/guide/task-guide';
import { useFinishGuide } from '@/guide/use-finish-guide';
import { useToast } from '@/components/toast';

export default function InstrumentDetail() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string; symbol?: string }>();
  const id = params.id;

  const instrumentQ = useInstrument(id);
  const item = instrumentQ.data;
  const symbol = item?.symbol ?? params.symbol;
  const isOption = item?.type === 'OPTION' || isOccSymbol(symbol);
  const marketSymbol = isOption ? undefined : symbol;
  const currency = item?.currency ?? 'USD';
  const sym = currencySymbol(currency);

  const [timeframe, setTimeframe] = useState<Timeframe>('1G');
  const [chartType, setChartType] = useState<ChartType>('line');
  const [scrubIndex, setScrubIndex] = useState<number | null>(null);
  const candlesQ = useCandles(marketSymbol, timeframe);
  usePrefetchCandles(marketSymbol, candlesQ.isSuccess);
  const quote = useQuote(marketSymbol);
  const live = useLivePrice(marketSymbol);
  useSymbolSubscription(marketSymbol ? [marketSymbol] : []);
  const [liveCandles, setLiveCandles] = useState<{ base?: CandleView[]; candles: CandleView[] }>({ candles: [] });

  useEffect(() => {
    const base = candlesQ.data;
    if (!live || !base) return;
    setLiveCandles((prev) => ({ base, candles: applyTick(prev.base === base ? prev.candles : base, live.price, live.at, timeframe) }));
  }, [live, timeframe, candlesQ.data]);

  useEffect(() => {
    if (isOption && symbol) router.replace(`/(app)/options/contract/${symbol}`);
  }, [isOption, symbol]);

  const watchlist = useWatchlist();
  const add = useAddWatchlist();
  const remove = useRemoveWatchlist();
  const toast = useToast();
  const { t } = useTranslation();
  const watched = (watchlist.data ?? []).some((i) => i.id === id);
  const priceAlerts = usePriceAlerts(id);
  const hasAlerts = (priceAlerts.data ?? []).length > 0;

  const positions = usePositions();
  const positionQty = Number((positions.data ?? []).find((p) => p.instrumentId === id)?.quantity ?? '0');

  const guide = useTaskGuide((s) => s.active);
  const advanceGuide = useTaskGuide((s) => s.advance);
  const finishGuide = useFinishGuide();

  useEffect(() => {
    if (!item || !guide || guide.stepId !== 'pickStock') return;
    if (guide.type === 'VIEW_DETAIL') {
      finishGuide();
    } else if (guide.type === 'WATCH_ADD') {
      advanceGuide('watchStar');
    } else if (guide.type === 'TOGGLE_CHART') {
      advanceGuide('chartToggle');
    } else if (guide.type === 'CHANGE_TIMEFRAME') {
      advanceGuide('timeframe');
    } else if (isOrderTask(guide.type)) {
      advanceGuide('tradeButton');
    }
  }, [item, guide, advanceGuide, finishGuide]);

  function toggleWatch() {
    if (!item) return;
    if (watched) {
      remove.mutate(id, { onError: () => toast.show(t('watchlist.removeFailed')) });
      return;
    }
    add.mutate(item, {
      onError: () => toast.show(t('watchlist.addFailed')),
      onSuccess: () => {
        const g = useTaskGuide.getState().active;
        if (g?.type === 'WATCH_ADD' && g.stepId === 'watchStar') finishGuide();
      },
    });
  }

  function selectTimeframe(tf: Timeframe) {
    setTimeframe(tf);
    setScrubIndex(null);
    const g = useTaskGuide.getState().active;
    if (g?.type === 'CHANGE_TIMEFRAME' && g.stepId === 'timeframe' && tf === '1Y') finishGuide();
  }

  function toggleChart() {
    setChartType((t) => (t === 'candle' ? 'line' : 'candle'));
    const g = useTaskGuide.getState().active;
    if (g?.type === 'TOGGLE_CHART' && g.stepId === 'chartToggle' && chartType === 'line') finishGuide();
  }

  function openOrder(side: 'BUY' | 'SELL') {
    const g = useTaskGuide.getState().active;
    if (g && g.stepId === 'tradeButton' && g.side === side) {
      advanceGuide(g.orderType === 'LIMIT' ? 'orderLimit' : 'orderSubmit');
    }
    router.push(`/(app)/order/${id}?side=${side}`);
  }

  const candles = candlesQ.data ? (liveCandles.base === candlesQ.data ? liveCandles.candles : candlesQ.data) : [];
  const candlesLoading = candlesQ.isLoading;
  const first = candles[0];
  const lastCandle = candles[candles.length - 1];
  const scrubbed = scrubIndex != null ? candles[scrubIndex] : undefined;
  const price = scrubbed?.c ?? live?.price ?? quote.data?.price ?? lastCandle?.c ?? null;

  const periodChange = first && price ? Number(price) - Number(first.c) : null;
  const periodPct = first && price && Number(first.c) !== 0 ? (Number(price) - Number(first.c)) / Number(first.c) * 100 : null;
  const chgColor = periodChange == null ? c.muted : periodChange > 0 ? c.up : periodChange < 0 ? c.down : c.muted;
  const sign = periodChange == null ? '' : periodChange > 0 ? '+' : periodChange < 0 ? '−' : '';

  const periodLow = candles.length ? Math.min(...candles.map((k) => Number(k.l))) : null;
  const periodHigh = candles.length ? Math.max(...candles.map((k) => Number(k.h))) : null;
  const volume = candles.reduce((s, k) => s + Number(k.v) * Number(k.c), 0);

  const tradeButtons = (
    <>
      <GuideTarget step="tradeButton" when={guide?.side === 'SELL'} style={{ flex: 1 }}>
        <Pressable
          style={[styles.actionBtn, { borderColor: c.border, opacity: positionQty <= 0 ? 0.4 : 1 }]}
          disabled={positionQty <= 0}
          onPress={() => openOrder('SELL')}
        >
          <AppText variant="emphasis">{t('common.sell')}</AppText>
        </Pressable>
      </GuideTarget>
      <GuideTarget step="tradeButton" when={guide?.side === 'BUY'} tint="light" style={{ flex: 1 }}>
        <Pressable style={[styles.actionBtn, { backgroundColor: c.brand, borderColor: c.brand }]} onPress={() => openOrder('BUY')}>
          <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{t('common.buy')}</AppText>
        </Pressable>
      </GuideTarget>
    </>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.iconBtn}>
          <AppText style={{ fontSize: 30, color: c.text, lineHeight: 32 }}>‹</AppText>
        </Pressable>
        {item ? (
          <View style={{ flexDirection: 'row' }}>
            <Pressable hitSlop={8} style={styles.iconBtn} onPress={() => router.push(`/(app)/alert/${item.id}?symbol=${item.symbol}`)}>
              <Svg width={21} height={21} viewBox="0 0 20 20" fill={hasAlerts ? c.brand : 'none'} stroke={c.brand} strokeWidth={1.8} strokeLinejoin="round">
                <Path d="M5 8a5 5 0 0110 0v4l1.5 2.5h-13L5 12z" />
                <Path d="M8 17h4" fill="none" strokeLinecap="round" />
              </Svg>
            </Pressable>
            <GuideTarget step="watchStar" radius={22}>
              <Pressable hitSlop={12} style={styles.iconBtn} onPress={toggleWatch}>
                <AppText style={{ fontSize: 22, color: c.brand, lineHeight: 24 }}>{watched ? '★' : '☆'}</AppText>
              </Pressable>
            </GuideTarget>
          </View>
        ) : null}
      </View>

      {!item ? (
        <View style={{ paddingHorizontal: 16, paddingTop: 8, gap: 12 }}>
          <Skeleton width={110} height={22} />
          <Skeleton width={170} height={13} />
          <Skeleton width={150} height={34} radius={10} style={{ marginTop: 8 }} />
          <View style={{ marginTop: 16 }}>
            <ChartSkeleton />
          </View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 8 }}>
          <View style={{ paddingHorizontal: 16, gap: 4 }}>
            <View style={styles.symRow}>
              <StockLogo symbol={item.symbol} size={36} />
              <AppText variant="section">{item.symbol}</AppText>
              <View style={[styles.pill, { backgroundColor: c.surface }]}>
                <AppText variant="micro" color="muted">{item.exchange}</AppText>
              </View>
            </View>
            <AppText variant="body" color="muted" numberOfLines={1}>{item.name}</AppText>
            <AppText variant="display" tabular style={{ marginTop: 8 }}>{price ? `${sym}${formatNumber(price)}` : '—'}</AppText>
            <View style={styles.chgRow}>
              {periodChange != null ? (
                <AppText variant="body" tabular style={{ fontWeight: '500', color: chgColor }}>
                  {sign}{sym}{formatNumber(Math.abs(periodChange))} ({pct(formatNumber(Math.abs(periodPct ?? 0)))})
                </AppText>
              ) : (
                <AppText variant="body" color="muted">—</AppText>
              )}
              <AppText variant="caption" color="muted"> {periodLabel(timeframe)}</AppText>
            </View>
          </View>

          <View style={{ marginHorizontal: 16, marginTop: 12, borderBottomWidth: 1, borderBottomColor: c.border }}>
            {candlesLoading ? (
              <ChartSkeleton />
            ) : (
              <PriceChart candles={candles} type={chartType} dateMode={timeframe === '1G' ? 'time' : timeframe === '1H' ? 'dateTime' : 'date'} onScrub={setScrubIndex} />
            )}
          </View>

          <View style={[styles.tabs, { backgroundColor: c.surface }]}>
            {TIMEFRAMES.map((tf) => {
              const active = tf === timeframe;
              return (
                <GuideTarget key={tf} step="timeframe" when={tf === '1Y'} radius={8} style={{ flex: 1 }}>
                  <Pressable onPress={() => selectTimeframe(tf)} style={[styles.tab, active ? { backgroundColor: c.brandSubtle } : null]}>
                    <AppText variant="caption" style={{ fontWeight: '600', color: active ? c.brandText : c.muted }}>{timeframeLabel(tf)}</AppText>
                  </Pressable>
                </GuideTarget>
              );
            })}
            <GuideTarget step="chartToggle" radius={8}>
              <Pressable onPress={toggleChart} style={[styles.typeBtn, { borderLeftColor: c.border }]}>
                <AppText variant="caption" color="muted">{chartType === 'candle' ? '∿' : '▮'}</AppText>
              </Pressable>
            </GuideTarget>
          </View>

          <View style={styles.stats}>
            <Stat label={t(`instrument.range${timeframe}`)} value={periodLow != null ? `${sym}${formatNumber(periodLow)} – ${sym}${formatNumber(periodHigh!)}` : '—'} />
            <Stat label={t(`instrument.volume${timeframe}`)} value={volume > 0 ? formatVolume(volume, sym) : '—'} />
            <Stat label={t('instrument.type')} value={item.type} />
            {positionQty > 0 ? <Stat label={t('instrument.inPortfolio')} value={t('common.units', { n: formatNumber(positionQty, 0), count: positionQty })} /> : <View style={{ width: '50%' }} />}
          </View>

          <MarketClosedCard style={{ marginHorizontal: 16, marginTop: 24 }} />

          <TipCard screen="instrument" style={{ marginHorizontal: 16, marginTop: 24 }} />

          <InsightCard symbol={symbol} />
        </ScrollView>
      )}

      {item ? (
        <View style={[styles.actions, { borderTopColor: c.border }]}>
          {item.type === 'STOCK' || item.type === 'ETF' ? <OptionsToggleBar symbol={item.symbol}>{tradeButtons}</OptionsToggleBar> : tradeButtons}
        </View>
      ) : null}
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

function formatVolume(v: number, sym: string): string {
  if (v >= 1e9) return `${sym}${i18n.t('instrument.billion', { v: formatNumber(v / 1e9) })}`;
  if (v >= 1e6) return `${sym}${i18n.t('instrument.million', { v: formatNumber(v / 1e6) })}`;
  if (v >= 1e3) return `${sym}${i18n.t('instrument.thousand', { v: formatNumber(v / 1e3) })}`;
  return `${sym}${formatNumber(v, 0)}`;
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 8 },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  symRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  chgRow: { flexDirection: 'row', alignItems: 'center' },
  tabs: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginTop: 12, borderRadius: 12, padding: 4, gap: 4 },
  tab: { height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  typeBtn: { width: 36, height: 28, alignItems: 'center', justifyContent: 'center', borderLeftWidth: 1 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: 16, marginTop: 24, rowGap: 16 },
  stat: { width: '50%', gap: 2, paddingRight: 12 },
  actions: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 28, borderTopWidth: 1 },
  actionBtn: { height: 52, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
