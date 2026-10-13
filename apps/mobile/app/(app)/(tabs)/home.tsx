import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { formatNumber, pct, separators, splitDecimal } from '@/format/money';
import { currencySymbol } from '@/format/money';
import { useNotifications, usePortfolio, usePositions, useWatchlist } from '@/api/hooks';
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
  const prices = usePriceStore((s) => s.prices);
  const priceOf = (symbol: string, fallback: string | null) =>
    prices[symbol.toUpperCase()]?.price ?? fallback;

  const guide = useTaskGuide((s) => s.active);
  const homePulseId =
    guide?.stepId === 'pickStock' && startsFromHoldings(guide)
      ? positions.find((p) => guide.type !== 'PARTIAL_SELL' || Number(p.quantity) >= 2)?.instrumentId
      : undefined;

  const buckets = portfolio.data?.byCurrency ?? [];
  const usd = buckets.find((b) => b.currency === 'USD');

  let positionsValueUSD = 0;
  for (const p of positions) {
    if (p.currency !== 'USD') continue;
    const price = priceOf(p.symbol, p.price);
    if (price) positionsValueUSD += Number(price) * Number(p.quantity);
  }
  const cashUSD = Number(usd?.cash ?? 0);
  const equity = cashUSD + positionsValueUSD;
  const pnl = equity - STARTING_CASH;
  const pnlPct = (pnl / STARTING_CASH) * 100;

  const full = formatNumber(equity);
  const [intPart, decPart] = splitDecimal(full);

  const notifications = useNotifications();
  const hasUnread = (notifications.data ?? []).some((n) => !n.read);
  const { first: name, initials, loading: nameLoading } = useDisplayName(t('common.investor'));

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={styles.top}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={[styles.avatar, { backgroundColor: c.brandSubtle }]}>
              {nameLoading ? null : <AppText variant="caption" color="brandText" style={{ fontWeight: '600' }}>{initials}</AppText>}
            </View>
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
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <AppText variant="caption" tabular style={{ fontWeight: '500', color: pnl >= 0 ? c.up : c.down }}>
                  {pnl >= 0 ? '+' : '−'}${formatNumber(Math.abs(pnl))} ({pct(formatNumber(Math.abs(pnlPct)))})
                </AppText>
                <AppText variant="caption" color="muted">{t('home.sinceStart')}</AppText>
              </View>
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
          {!positionsQ.isLoading && positions.length > 0 ? (
            <View style={styles.ccyRow}>
              <Illustration name="home-holdings" style={{ width: 36 }} />
              <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                <AppText variant="bodyMedium" style={{ fontWeight: '500' }}>{t('home.holdings')}</AppText>
                <AppText variant="caption" color="muted" tabular>{t('common.shares', { n: positions.length, count: positions.length })}</AppText>
              </View>
              <AppText variant="bodyMedium" tabular style={{ fontWeight: '500' }}>
                ${formatNumber(positionsValueUSD)}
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
            const price = priceOf(p.symbol, p.price);
            const value = price ? Number(price) * Number(p.quantity) : null;
            const pPnl = price ? (Number(price) - Number(p.avgCost)) * Number(p.quantity) : null;
            const cost = Number(p.avgCost) * Number(p.quantity);
            const pPct = pPnl != null && cost > 0 ? (pPnl / cost) * 100 : null;
            return (
              <GuideTarget key={p.instrumentId} step="pickStock" when={p.instrumentId === homePulseId} radius={0}>
              <Pressable
                style={[styles.posRow, { borderBottomColor: c.border }]}
                onPress={() => router.push(`/(app)/instrument/${p.instrumentId}?symbol=${p.symbol}`)}
              >
                <StockLogo symbol={p.symbol} size={36} />
                <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                  <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{p.symbol}</AppText>
                  <AppText variant="caption" color="muted" tabular numberOfLines={1}>
                    {t('home.positionMeta', { qty: formatNumber(p.quantity, 0), count: Number(p.quantity), avg: `${currencySymbol(p.currency)}${formatNumber(p.avgCost)}` })}
                  </AppText>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <AppText variant="bodyMedium" tabular style={{ fontWeight: '500' }}>
                    {value != null ? `${currencySymbol(p.currency)}${formatNumber(value)}` : '—'}
                  </AppText>
                  {pPnl != null ? (
                    <AppText variant="caption" tabular style={{ fontWeight: '500', color: pPnl >= 0 ? c.up : c.down }}>
                      {pPnl >= 0 ? '+' : '−'}{currencySymbol(p.currency)}{formatNumber(Math.abs(pPnl))}
                      {pPct != null ? ` (${pct(formatNumber(Math.abs(pPct)))})` : ''}
                    </AppText>
                  ) : null}
                </View>
              </Pressable>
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
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 16, paddingRight: 8, paddingTop: 4 },
  avatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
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
