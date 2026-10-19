import { Pressable, StyleSheet, View } from 'react-native';
import { ScrollView, type Swipeable } from 'react-native-gesture-handler';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { formatNumber, pct, separators, splitDecimal } from '@/format/money';
import { currencySymbol } from '@/format/money';
import { useEquityBaselines, useNotifications, usePortfolio, usePositions, useProfile, useWatchlist } from '@/api/hooks';
import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Avatar } from '@/components/avatar';
import { useDisplayName } from '@/auth/use-display-name';
import { TipCard } from '@/components/tip-card';
import { LeaderboardHomeCard } from '@/leaderboard/home-card';
import { STARTING_CASH, currencyName } from '@/api/config';
import { useSymbolSubscription } from '@/ws/use-symbol-subscription';
import { usePriceStore } from '@/ws/price-store';
import { Skeleton, ListRowSkeleton } from '@/components/skeleton';
import { StockLogo } from '@/components/stock-logo';
import { Illustration } from '@/illustrations/themed-svg';
import { CurrencyFlag } from '@/components/currency-flag';
import { GuideTarget } from '@/guide/guide-target';
import { startsFromHoldings, useTaskGuide } from '@/guide/task-guide';
import { TourTarget } from '@/tour/tour-target';
import { useTranslation } from 'react-i18next';
import { OptionKindBadge } from '@/options/option-kind-badge';
import { optionTitle } from '@/format/option';
import { direction, directionSign } from '@/format/money';
import { trendColor } from '@/theme/trend';
import { TradeSwipeRow } from '@/components/trade-swipe-row';

type ChangeRange = 'start' | 'day' | 'week' | 'month';

const RANGES: ChangeRange[] = ['start', 'day', 'week', 'month'];
const RANGE_KEY = 'home.changeRange';
const RANGE_LABELS: Record<ChangeRange, string> = {
  start: 'home.rangeStart',
  day: 'home.rangeDay',
  week: 'home.rangeWeek',
  month: 'home.rangeMonth',
};

export default function HomeScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  const portfolio = usePortfolio();
  const positionsQ = usePositions();
  const watchlist = useWatchlist();
  const positions = positionsQ.data ?? [];

  useSymbolSubscription(positions.map((p) => p.symbol));
  const liveOptions = usePriceStore((s) => s.options);
  const prices = usePriceStore((s) => s.prices);
  const priceOf = (symbol: string, fallback: string | null) =>
    prices[symbol.toUpperCase()]?.price ?? fallback;
  const positionPrice = (p: (typeof positions)[number]) =>
    p.option ? (liveOptions[p.symbol.toUpperCase()]?.mark ?? p.price) : priceOf(p.symbol, p.price);

  const guide = useTaskGuide((s) => s.active);
  const openRow = useRef<Swipeable | null>(null);
  const onRowOpen = (row: Swipeable) => {
    if (openRow.current && openRow.current !== row) openRow.current.close();
    openRow.current = row;
  };
  const homePulseId =
    guide?.stepId === 'pickStock' && startsFromHoldings(guide)
      ? positions.find((p) => !p.option && (guide.type !== 'PARTIAL_SELL' || Number(p.quantity) >= 2))?.instrumentId
      : undefined;

  const buckets = portfolio.data?.byCurrency ?? [];
  const usd = buckets.find((b) => b.currency === 'USD');

  let stocksValueUSD = 0;
  let optionsValueUSD = 0;
  let stockCount = 0;
  let contractCount = 0;
  for (const p of positions) {
    if (p.option) contractCount += Number(p.quantity);
    else stockCount += 1;
    if (p.currency !== 'USD') continue;
    const price = positionPrice(p);
    if (!price) continue;
    const value = Number(price) * Number(p.quantity) * (p.multiplier ?? 1);
    if (p.option) optionsValueUSD += value;
    else stocksValueUSD += value;
  }
  const positionsValueUSD = stocksValueUSD + optionsValueUSD;
  const cashUSD = Number(usd?.cash ?? 0);
  const equity = cashUSD + positionsValueUSD;
  const baselines = useEquityBaselines();
  const [range, setRange] = useState<ChangeRange>('start');
  useEffect(() => {
    AsyncStorage.getItem(RANGE_KEY)
      .then((saved) => {
        if (saved && (RANGES as string[]).includes(saved)) setRange(saved as ChangeRange);
      })
      .catch(() => undefined);
  }, []);
  const cycleRange = () => {
    const next = RANGES[(RANGES.indexOf(range) + 1) % RANGES.length];
    setRange(next);
    AsyncStorage.setItem(RANGE_KEY, next).catch(() => undefined);
  };
  const base = range === 'start' ? STARTING_CASH : baselines.data ? Number(baselines.data[range]) : null;
  const pnl = base != null ? equity - base : null;
  const pnlPct = pnl != null && base ? (pnl / base) * 100 : 0;

  const full = formatNumber(equity);
  const [intPart, decPart] = splitDecimal(full);

  const notifications = useNotifications();
  const hasUnread = (notifications.data ?? []).some((n) => !n.read);
  const { first: name, initials, loading: nameLoading } = useDisplayName(t('common.investor'));
  const profile = useProfile();

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={styles.top}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Pressable onPress={() => router.push('/(app)/(tabs)/profile')} hitSlop={6}>
              <Avatar avatar={profile.data?.avatar} initials={nameLoading ? '' : initials} size={32} />
            </Pressable>
            {nameLoading ? <Skeleton width={120} height={18} /> : <AppText variant="emphasis">{t('home.hello', { name })}</AppText>}
          </View>
          <TourTarget id="bell">
            <Pressable style={styles.bell} onPress={() => router.push('/(app)/notifications')} hitSlop={6}>
              <Svg width={20} height={20} viewBox="0 0 20 20" fill="none" stroke={c.text} strokeWidth={1.8} strokeLinejoin="round">
                <Path d="M5 8a5 5 0 0110 0v4l1.5 2.5h-13L5 12z" />
                <Path d="M8 17h4" />
              </Svg>
              {hasUnread ? <View style={[styles.dot, { backgroundColor: c.brand, borderColor: c.bg }]} /> : null}
            </Pressable>
          </TourTarget>
        </View>

        <TipCard screen="home" style={{ marginHorizontal: 16, marginTop: 8 }} />

        <TourTarget id="equity" style={styles.equity}>
          <AppText variant="caption" color="muted">{t('home.accountValue')}</AppText>
          {portfolio.isLoading ? (
            <View style={{ gap: 10, paddingVertical: 4 }}>
              <Skeleton width={200} height={38} radius={10} />
              <Skeleton width={150} height={13} />
            </View>
          ) : (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                <AppText style={[styles.big, { color: c.text }]} tabular>${intPart}</AppText>
                <AppText style={[styles.big, { color: c.muted }]} tabular>{separators().decimal}{decPart}</AppText>
              </View>
              <Pressable onPress={cycleRange} hitSlop={8} style={styles.changeRow} accessibilityRole="button">
                {pnl != null ? (
                  <AppText variant="caption" tabular style={{ fontWeight: '500', color: trendColor(direction(pnl, 2), c) }}>
                    {directionSign(direction(pnl, 2))}${formatNumber(Math.abs(pnl))} ({pct(formatNumber(Math.abs(pnlPct)))})
                  </AppText>
                ) : (
                  <Skeleton width={110} height={13} />
                )}
                <AppText variant="caption" color="muted">· {t(RANGE_LABELS[range])}</AppText>
                <Svg width={12} height={12} viewBox="0 0 12 12" fill="none" stroke={c.muted} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M3.5 4.5L6 2l2.5 2.5M3.5 7.5L6 10l2.5-2.5" />
                </Svg>
              </Pressable>
            </>
          )}
        </TourTarget>

        <LeaderboardHomeCard />

        <View style={{ paddingHorizontal: 8, gap: 2 }}>
          {buckets.map((b, i) => (
            <TourTarget key={b.currency} id={i === 0 ? 'cash' : undefined} style={styles.ccyRow}>
              <CurrencyFlag currency={b.currency} size={36} />
              <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                <AppText variant="bodyMedium" style={{ fontWeight: '500' }}>{currencyName(b.currency)}</AppText>
                <AppText variant="caption" color="muted">{t('home.cash')}</AppText>
              </View>
              <AppText variant="bodyMedium" tabular style={{ fontWeight: '500' }}>
                {currencySymbol(b.currency)}{formatNumber(b.cash)}
              </AppText>
            </TourTarget>
          ))}
          {!positionsQ.isLoading && stockCount > 0 ? (
            <View style={styles.ccyRow}>
              <Illustration name="home-holdings" style={{ width: 36 }} />
              <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                <AppText variant="bodyMedium" style={{ fontWeight: '500' }}>{t('home.holdings')}</AppText>
                <AppText variant="caption" color="muted" tabular>{t('common.shares', { n: stockCount, count: stockCount })}</AppText>
              </View>
              <AppText variant="bodyMedium" tabular style={{ fontWeight: '500' }}>
                ${formatNumber(stocksValueUSD)}
              </AppText>
            </View>
          ) : null}
          {!positionsQ.isLoading && contractCount > 0 ? (
            <View style={styles.ccyRow}>
              <Illustration name="home-options" style={{ width: 36 }} />
              <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                <AppText variant="bodyMedium" style={{ fontWeight: '500' }}>{t('options.title')}</AppText>
                <AppText variant="caption" color="muted" tabular>{t('options.contracts', { n: formatNumber(contractCount, 0) })}</AppText>
              </View>
              <AppText variant="bodyMedium" tabular style={{ fontWeight: '500' }}>
                ${formatNumber(optionsValueUSD)}
              </AppText>
            </View>
          ) : null}
        </View>

        <AppText variant="emphasis" tabular style={styles.secTitle}>{t('home.myAssets')}{positionsQ.isLoading ? '' : ` · ${positions.length}`}</AppText>
        {positionsQ.isLoading ? (
          <ListRowSkeleton count={3} />
        ) : positions.length === 0 ? (
          <View style={styles.empty}>
            <Illustration name="empty-portfolio" style={styles.emptyArt} />
            <AppText variant="emphasis">{t('home.emptyTitle')}</AppText>
            <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>{t('home.emptyDesc')}</AppText>
            <Pressable onPress={() => router.push('/(app)/(tabs)/discover')} hitSlop={8} style={styles.emptyLink}>
              <AppText variant="bodyMedium" style={{ color: c.brandText, fontWeight: '600' }}>{t('home.emptyAction')}</AppText>
            </Pressable>
          </View>
        ) : (
        <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
          {positions.map((p) => {
            const m = p.multiplier ?? 1;
            const price = positionPrice(p);
            const value = price ? Number(price) * Number(p.quantity) * m : null;
            const pPnl = price ? (Number(price) - Number(p.avgCost)) * Number(p.quantity) * m : null;
            const cost = Number(p.avgCost) * Number(p.quantity) * m;
            const pPct = pPnl != null && cost > 0 ? (pPnl / cost) * 100 : null;
            return (
              <GuideTarget key={p.instrumentId} step="pickStock" when={p.instrumentId === homePulseId} radius={0}>
              <TradeSwipeRow
                enabled={!guide}
                onOpen={onRowOpen}
                onBuy={() => router.push(`/(app)/order/${p.instrumentId}?side=BUY`)}
                onSell={() => router.push(`/(app)/order/${p.instrumentId}?side=SELL`)}
              >
              <Pressable
                style={[styles.posRow, { borderBottomColor: c.border, backgroundColor: c.bg }]}
                onPress={() =>
                  p.option
                    ? router.push(`/(app)/options/contract/${p.symbol}`)
                    : router.push(`/(app)/instrument/${p.instrumentId}?symbol=${p.symbol}`)
                }
              >
                <View>
                  <StockLogo symbol={p.option?.underlying ?? p.symbol} size={36} />
                  {p.option ? <OptionKindBadge kind={p.option.type} /> : null}
                </View>
                <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                  <AppText variant="bodyMedium" tabular numberOfLines={1} style={{ fontWeight: '600' }}>{p.option ? optionTitle(p.option) : p.symbol}</AppText>
                  <AppText variant="caption" color="muted" tabular numberOfLines={1}>
                    {t(p.option ? 'options.positionMeta' : 'home.positionMeta', { qty: formatNumber(p.quantity, 0), count: Number(p.quantity), avg: `${currencySymbol(p.currency)}${formatNumber(p.avgCost)}` })}
                  </AppText>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <AppText variant="bodyMedium" tabular style={{ fontWeight: '500' }}>
                    {value != null ? `${currencySymbol(p.currency)}${formatNumber(value)}` : '—'}
                  </AppText>
                  {pPnl != null ? (
                    <AppText variant="caption" tabular style={{ fontWeight: '500', color: trendColor(direction(pPnl, 2), c) }}>
                      {directionSign(direction(pPnl, 2))}{currencySymbol(p.currency)}{formatNumber(Math.abs(pPnl))}
                      {pPct != null ? ` (${pct(formatNumber(Math.abs(pPct)))})` : ''}
                    </AppText>
                  ) : null}
                </View>
              </Pressable>
              </TradeSwipeRow>
              </GuideTarget>
            );
          })}
        </View>
        )}

        <AppText variant="emphasis" style={[styles.secTitle, { paddingTop: 28 }]}>{t('home.lists')}</AppText>
        <View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.border }}>
          <Pressable style={styles.listRow} onPress={() => router.push('/(app)/watchlist')}>
            <Illustration name="home-watchlist" style={{ width: 40 }} />
            <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
              <AppText variant="bodyMedium" style={{ fontWeight: '500' }}>{t('home.watchlist')}</AppText>
              <AppText variant="caption" color="muted" tabular>{t('common.shares', { n: (watchlist.data ?? []).length, count: (watchlist.data ?? []).length })}</AppText>
            </View>
            <AppText style={{ fontSize: 20, color: c.muted }}>›</AppText>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  changeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 16, paddingRight: 8, paddingTop: 4 },
  bell: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 11, right: 12, width: 7, height: 7, borderRadius: 4, borderWidth: 1.5 },
  equity: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 16, gap: 6 },
  big: { fontSize: 40, fontWeight: '600', letterSpacing: -0.8, lineHeight: 44 },
  ccyRow: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 60, paddingHorizontal: 8 },
  secTitle: { paddingHorizontal: 16, paddingTop: 24, paddingBottom: 8 },
  empty: { alignItems: 'center', gap: 6, paddingTop: 0, paddingHorizontal: 24 },
  emptyArt: { width: 96, marginBottom: 2 },
  emptyLink: { height: 40, justifyContent: 'center' },
  posRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
});
