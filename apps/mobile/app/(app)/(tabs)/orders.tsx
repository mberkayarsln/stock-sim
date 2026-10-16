import { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { formatNumber, currencySymbol } from '@/format/money';
import { useCancelOrder, useOrders, useQuotes } from '@/api/hooks';
import { OrderView } from '@/api/types';
import { ListRowSkeleton } from '@/components/skeleton';
import { useToast } from '@/components/toast';
import { Illustration } from '@/illustrations/themed-svg';
import { i18n } from '@/i18n';
import { shortDateTime } from '@/format/date';
import { useTranslation } from 'react-i18next';
import { TipCard } from '@/components/tip-card';
import { optionTitle } from '@/format/option';
import { direction, directionSign } from '@/format/money';
import { trendColor } from '@/theme/trend';

type Tab = 'pending' | 'history';

function meta(o: OrderView): string {
  const sym = currencySymbol(o.currency);
  const type = i18n.t(o.type === 'LIMIT' ? 'orders.typeLimit' : 'orders.typeMarket');
  const price = o.type === 'LIMIT' && o.limitPrice ? ` @ ${sym}${formatNumber(o.limitPrice)}` : '';
  return i18n.t(o.option ? 'orders.optionMeta' : 'orders.meta', { type, qty: formatNumber(o.quantity, 0), count: Number(o.quantity), price });
}

function titleOf(o: OrderView): string {
  return o.option ? optionTitle(o.option) : o.symbol;
}

function OrderTitle({ o }: { o: OrderView }) {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  return (
    <View style={styles.sideRow}>
      <AppText variant="bodyMedium" tabular numberOfLines={1} style={{ fontWeight: '600', flexShrink: 1 }}>{titleOf(o)}</AppText>
      <View style={[styles.badge, { backgroundColor: c.surface }]}>
        <AppText variant="micro" color="muted" style={{ fontWeight: '600', letterSpacing: 0.4 }}>{t(o.side === 'BUY' ? 'orders.sideBUY' : 'orders.sideSELL')}</AppText>
      </View>
    </View>
  );
}

function orderTime(iso: string): string {
  return shortDateTime(new Date(iso));
}

export default function OrdersScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('pending');
  const orders = useOrders();
  const cancel = useCancelOrder();
  const toast = useToast();
  const { t } = useTranslation();
  const [cancelling, setCancelling] = useState<Set<string>>(new Set());
  const [refreshing, setRefreshing] = useState(false);

  function cancelOrder(o: OrderView) {
    if (cancelling.has(o.id)) return;
    setCancelling((prev) => new Set(prev).add(o.id));
    cancel.mutate(o.id, {
      onSuccess: () => toast.show(t('orders.cancelled', { symbol: titleOf(o) })),
      onError: () => {
        toast.show(t('orders.cancelFailed'));
        setCancelling((prev) => {
          const next = new Set(prev);
          next.delete(o.id);
          return next;
        });
      },
    });
  }

  async function refresh() {
    setRefreshing(true);
    await orders.refetch();
    setRefreshing(false);
  }

  const all = orders.data ?? [];
  const pending = all.filter((o) => o.status === 'PENDING' || o.status === 'NEW');
  const marketSymbols = [...new Set(pending.filter((o) => o.type === 'MARKET' && !o.option).map((o) => o.symbol))];
  const quotes = useQuotes(marketSymbols);
  const lastPrice = new Map((quotes.data ?? []).map((q) => [q.symbol.toUpperCase(), q.price]));

  function pendingAmount(o: OrderView): string {
    const sym = currencySymbol(o.currency);
    const m = o.multiplier ?? 1;
    if (o.type === 'LIMIT' && o.limitPrice) {
      return `${sym}${formatNumber(Number(o.limitPrice) * Number(o.quantity) * m)}`;
    }
    const price = o.option ? null : lastPrice.get(o.symbol.toUpperCase());
    return price ? `≈ ${sym}${formatNumber(Number(price) * Number(o.quantity))}` : t('orders.marketPrice');
  }
  const history = all.filter((o) => o.status !== 'PENDING' && o.status !== 'NEW');

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={{ paddingTop: 8, paddingBottom: 12, gap: 16 }}>
        <AppText variant="title" style={{ paddingHorizontal: 16 }}>{t('orders.title')}</AppText>
        <View style={{ paddingHorizontal: 16 }}>
          <View style={[styles.tabs, { backgroundColor: c.surface }]}>
            {(['pending', 'history'] as const).map((key) => {
              const selected = key === tab;
              const label = key === 'pending' ? `${t('orders.pending')}${pending.length ? ` · ${pending.length}` : ''}` : t('orders.history');
              return (
                <Pressable key={key} onPress={() => setTab(key)} style={[styles.tab, selected ? [{ backgroundColor: c.raised }, theme.segmentShadow] : null]}>
                  <AppText variant="caption" tabular style={{ fontWeight: '500', color: selected ? c.text : c.muted }}>{label}</AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      <ScrollView
        style={{ borderTopWidth: 1, borderTopColor: c.border }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      >
        <TipCard screen="orders" style={{ margin: 16, marginBottom: 4 }} />
        {orders.isLoading ? (
          <ListRowSkeleton count={5} />
        ) : tab === 'pending' ? (
          pending.length === 0 ? (
            <Empty art="empty-orders" title={t('orders.emptyPending')} desc={t('orders.emptyPendingDesc')} />
          ) : (
            pending.map((o) => {
              const busy = cancelling.has(o.id);
              return (
                <View key={o.id} style={[styles.row, { borderBottomColor: c.border }]}>
                  <View style={[styles.left, { opacity: busy ? 0.5 : 1 }]}>
                    <OrderTitle o={o} />
                    <AppText variant="caption" color="muted" tabular>{meta(o)}</AppText>
                    <AppText variant="caption" color="muted" tabular>{orderTime(o.createdAt)}</AppText>
                  </View>
                  <View style={styles.right}>
                    <AppText variant="bodyMedium" tabular style={{ fontWeight: '500', opacity: busy ? 0.5 : 1 }}>
                      {pendingAmount(o)}
                    </AppText>
                    {busy ? (
                      <View style={[styles.cancelBtn, styles.cancelBusy]}>
                        <ActivityIndicator size="small" color={c.muted} />
                        <AppText variant="bodyMedium" color="muted">{t('orders.cancelling')}</AppText>
                      </View>
                    ) : (
                      <Pressable onPress={() => cancelOrder(o)} style={styles.cancelBtn} hitSlop={8}>
                        <AppText variant="bodyMedium" color="brandText">{t('orders.cancel')}</AppText>
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            })
          )
        ) : history.length === 0 ? (
          <Empty art="empty-orders" title={t('orders.emptyHistory')} desc={t('orders.emptyHistoryDesc')} />
        ) : (
          history.map((o) => {
            const done = o.status === 'FILLED';
            const statusColor = done ? c.text : c.muted;
            const hasPnl = o.realizedPnl != null;
            const pnl = Number(o.realizedPnl ?? 0);
            return (
              <View key={o.id} style={[styles.row, { borderBottomColor: c.border }]}>
                <View style={styles.left}>
                  <OrderTitle o={o} />
                  <AppText variant="caption" color="muted" tabular>{meta(o)}</AppText>
                  <View style={styles.statusRow}>
                    <View style={[styles.dot, { backgroundColor: done ? c.brand : c.muted }]} />
                    <AppText variant="caption" style={{ color: statusColor, fontWeight: '500' }}>{t(`orders.status${o.status}` as never, { defaultValue: o.status })}</AppText>
                    <AppText variant="caption" color="muted" tabular>· {orderTime(o.filledAt ?? o.cancelledAt ?? o.createdAt)}</AppText>
                  </View>
                </View>
                <View style={[styles.right, { alignItems: 'flex-end', gap: 4 }]}>
                  <AppText variant="bodyMedium" tabular style={{ fontWeight: '500', color: done ? c.text : c.muted }}>
                    {done && o.filledPrice ? `${currencySymbol(o.currency)}${formatNumber(Number(o.filledPrice) * Number(o.filledQuantity ?? o.quantity) * (o.multiplier ?? 1))}` : '—'}
                  </AppText>
                  {hasPnl ? (
                    <AppText variant="caption" tabular style={{ fontWeight: '500', color: trendColor(direction(pnl, 2), c) }}>
                      {directionSign(direction(pnl, 2))}{currencySymbol(o.currency)}{formatNumber(Math.abs(pnl))}
                    </AppText>
                  ) : null}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

function Empty({ art, title, desc }: { art: string; title: string; desc: string }) {
  return (
    <View style={styles.empty}>
      <Illustration name={art} style={styles.emptyArt} />
      <AppText variant="emphasis">{title}</AppText>
      <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>{desc}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', height: 40, borderRadius: 12, padding: 3, gap: 2 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  left: { gap: 4, minWidth: 0, flexShrink: 1 },
  sideRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  right: { alignItems: 'flex-end', justifyContent: 'space-between' },
  cancelBtn: { marginRight: -8, paddingHorizontal: 8, paddingVertical: 6 },
  cancelBusy: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 24 },
  emptyArt: { width: 140, marginBottom: 8 },
});
