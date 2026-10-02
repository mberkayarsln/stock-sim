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

type Tab = 'pending' | 'history';

function meta(o: OrderView): string {
  const sym = currencySymbol(o.currency);
  const type = o.type === 'LIMIT' ? 'Limit' : 'Piyasa';
  const price = o.type === 'LIMIT' && o.limitPrice ? ` @ ${sym}${formatNumber(o.limitPrice)}` : '';
  return `${type} · ${formatNumber(o.quantity, 0)} adet${price}`;
}

function orderTime(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

const STATUS_LABEL: Record<string, string> = {
  FILLED: 'Gerçekleşti',
  REJECTED: 'Reddedildi',
  CANCELLED: 'İptal edildi',
  PENDING: 'Bekliyor',
  NEW: 'Bekliyor',
};

export default function OrdersScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('pending');
  const orders = useOrders();
  const cancel = useCancelOrder();
  const toast = useToast();
  const [cancelling, setCancelling] = useState<Set<string>>(new Set());
  const [refreshing, setRefreshing] = useState(false);

  function cancelOrder(o: OrderView) {
    if (cancelling.has(o.id)) return;
    setCancelling((prev) => new Set(prev).add(o.id));
    cancel.mutate(o.id, {
      onSuccess: () => toast.show(`${o.symbol} emri iptal edildi`),
      onError: () => {
        toast.show('Emir iptal edilemedi, lütfen tekrar deneyin');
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
  const marketSymbols = [...new Set(pending.filter((o) => o.type === 'MARKET').map((o) => o.symbol))];
  const quotes = useQuotes(marketSymbols);
  const lastPrice = new Map((quotes.data ?? []).map((q) => [q.symbol.toUpperCase(), q.price]));

  function pendingAmount(o: OrderView): string {
    const sym = currencySymbol(o.currency);
    if (o.type === 'LIMIT' && o.limitPrice) {
      return `${sym}${formatNumber(Number(o.limitPrice) * Number(o.quantity))}`;
    }
    const price = lastPrice.get(o.symbol.toUpperCase());
    return price ? `≈ ${sym}${formatNumber(Number(price) * Number(o.quantity))}` : 'Piyasa fiyatı';
  }
  const history = all.filter((o) => o.status !== 'PENDING' && o.status !== 'NEW');

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={{ paddingTop: 8, paddingBottom: 12, gap: 16 }}>
        <AppText variant="title" style={{ paddingHorizontal: 16 }}>Emirler</AppText>
        <View style={{ paddingHorizontal: 16 }}>
          <View style={[styles.tabs, { backgroundColor: c.surface }]}>
            {(['pending', 'history'] as const).map((t) => {
              const selected = t === tab;
              const label = t === 'pending' ? `Bekleyen${pending.length ? ` · ${pending.length}` : ''}` : 'Geçmiş';
              return (
                <Pressable key={t} onPress={() => setTab(t)} style={[styles.tab, selected ? [{ backgroundColor: c.raised }, theme.segmentShadow] : null]}>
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
        {orders.isLoading ? (
          <ListRowSkeleton count={5} />
        ) : tab === 'pending' ? (
          pending.length === 0 ? (
            <Empty art="empty-orders" title="Bekleyen emrin yok" desc="Limit emirlerin gerçekleşene kadar burada görünür." />
          ) : (
            pending.map((o) => {
              const busy = cancelling.has(o.id);
              return (
                <View key={o.id} style={[styles.row, { borderBottomColor: c.border }]}>
                  <View style={[styles.left, { opacity: busy ? 0.5 : 1 }]}>
                    <View style={styles.sideRow}>
                      <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{o.symbol}</AppText>
                      <View style={[styles.badge, { backgroundColor: c.surface }]}>
                        <AppText variant="micro" color="muted" style={{ fontWeight: '600', letterSpacing: 0.4 }}>{o.side === 'BUY' ? 'ALIŞ' : 'SATIŞ'}</AppText>
                      </View>
                    </View>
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
                        <AppText variant="bodyMedium" color="muted">İptal ediliyor</AppText>
                      </View>
                    ) : (
                      <Pressable onPress={() => cancelOrder(o)} style={styles.cancelBtn} hitSlop={8}>
                        <AppText variant="bodyMedium" color="brandText">İptal et</AppText>
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            })
          )
        ) : history.length === 0 ? (
          <Empty art="empty-history" title="Geçmiş emrin yok" desc="Gerçekleşen, reddedilen ve iptal emirler burada görünür." />
        ) : (
          history.map((o) => {
            const done = o.status === 'FILLED';
            const statusColor = done ? c.text : c.muted;
            const hasPnl = o.realizedPnl != null;
            const pnl = Number(o.realizedPnl ?? 0);
            return (
              <View key={o.id} style={[styles.row, { borderBottomColor: c.border }]}>
                <View style={styles.left}>
                  <View style={styles.sideRow}>
                    <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{o.symbol}</AppText>
                    <View style={[styles.badge, { backgroundColor: c.surface }]}>
                      <AppText variant="micro" color="muted" style={{ fontWeight: '600', letterSpacing: 0.4 }}>{o.side === 'BUY' ? 'ALIŞ' : 'SATIŞ'}</AppText>
                    </View>
                  </View>
                  <AppText variant="caption" color="muted" tabular>{meta(o)}</AppText>
                  <View style={styles.statusRow}>
                    <View style={[styles.dot, { backgroundColor: done ? c.brand : c.muted }]} />
                    <AppText variant="caption" style={{ color: statusColor, fontWeight: '500' }}>{STATUS_LABEL[o.status] ?? o.status}</AppText>
                    <AppText variant="caption" color="muted" tabular>· {orderTime(o.filledAt ?? o.cancelledAt ?? o.createdAt)}</AppText>
                  </View>
                </View>
                <View style={[styles.right, { alignItems: 'flex-end', gap: 4 }]}>
                  <AppText variant="bodyMedium" tabular style={{ fontWeight: '500', color: done ? c.text : c.muted }}>
                    {done && o.filledPrice ? `${currencySymbol(o.currency)}${formatNumber(Number(o.filledPrice) * Number(o.filledQuantity ?? o.quantity))}` : '—'}
                  </AppText>
                  {hasPnl ? (
                    <AppText variant="caption" tabular style={{ fontWeight: '500', color: pnl >= 0 ? c.up : c.down }}>
                      {pnl >= 0 ? '+' : '−'}{currencySymbol(o.currency)}{formatNumber(Math.abs(pnl))}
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
