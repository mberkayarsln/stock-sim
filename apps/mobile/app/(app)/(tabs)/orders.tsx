import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCancelOrder, useOrders } from '@/api/hooks';
import { OrderView } from '@/api/types';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { SegmentControl } from '@/components/segment-control';
import { formatMoney } from '@/format/money';

type Tab = 'pending' | 'history';

function orderMeta(o: OrderView): string {
  const type = o.type === 'LIMIT' ? 'Limit' : 'Piyasa';
  const price =
    o.type === 'LIMIT' && o.limitPrice
      ? ` @ ${o.currency ? formatMoney(o.limitPrice, o.currency) : o.limitPrice}`
      : '';
  return `${type} · ${o.quantity} adet${price}`;
}

function orderTime(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function notional(o: OrderView): number {
  const price = Number(o.filledPrice ?? o.limitPrice ?? '0');
  return price * Number(o.quantity);
}

function PendingRow({
  o,
  onCancel,
}: {
  o: OrderView;
  onCancel: (id: string) => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.row, { borderBottomColor: theme.colors.border }]}>
      <View style={styles.left}>
        <View style={styles.sideRow}>
          <View style={[styles.badge, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <AppText variant="micro" style={{ fontWeight: '600', letterSpacing: 0.4 }}>
              {o.side === 'BUY' ? 'AL' : 'SAT'}
            </AppText>
          </View>
          <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>
            {o.symbol ?? '—'}
          </AppText>
        </View>
        <AppText variant="caption" color="muted" tabular>{orderMeta(o)}</AppText>
        <AppText variant="caption" color="muted" tabular>{orderTime(o.createdAt)}</AppText>
      </View>
      <View style={styles.right}>
        <AppText variant="bodyMedium" tabular>
          {o.currency ? formatMoney(notional(o), o.currency) : '—'}
        </AppText>
        <Pressable onPress={() => onCancel(o.id)} hitSlop={8}>
          <AppText variant="bodyMedium" color="brandText">İptal et</AppText>
        </Pressable>
      </View>
    </View>
  );
}

function HistoryRow({ o }: { o: OrderView }) {
  const theme = useTheme();
  const c = theme.colors;
  const statusMap: Record<string, { label: string; color: string }> = {
    FILLED: { label: 'Gerçekleşti', color: c.up },
    REJECTED: { label: 'Reddedildi', color: c.down },
    CANCELLED: { label: 'İptal', color: c.muted },
    NEW: { label: 'Yeni', color: c.muted },
    PENDING: { label: 'Bekliyor', color: c.muted },
  };
  const st = statusMap[o.status] ?? { label: o.status, color: c.muted };
  const hasPnl = o.status === 'FILLED' && o.side === 'SELL' && o.realizedPnl != null;
  const pnlNum = Number(o.realizedPnl ?? '0');

  return (
    <View style={[styles.row, { borderBottomColor: c.border }]}>
      <View style={styles.left}>
        <View style={styles.sideRow}>
          <View style={[styles.badge, { backgroundColor: c.surface, borderColor: c.border }]}>
            <AppText variant="micro" style={{ fontWeight: '600', letterSpacing: 0.4 }}>
              {o.side === 'BUY' ? 'AL' : 'SAT'}
            </AppText>
          </View>
          <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{o.symbol ?? '—'}</AppText>
        </View>
        <AppText variant="caption" color="muted" tabular>{orderMeta(o)}</AppText>
        <View style={styles.statusRow}>
          <View style={[styles.dot, { backgroundColor: st.color }]} />
          <AppText variant="caption" style={{ color: st.color, fontWeight: '500' }}>{st.label}</AppText>
          <AppText variant="caption" color="muted" tabular>· {orderTime(o.filledAt ?? o.cancelledAt ?? o.createdAt)}</AppText>
        </View>
      </View>
      <View style={[styles.right, { alignItems: 'flex-end', gap: 4 }]}>
        <AppText variant="bodyMedium" tabular>
          {o.currency && o.status === 'FILLED' ? formatMoney(notional(o), o.currency) : '—'}
        </AppText>
        {hasPnl ? (
          <>
            <AppText
              variant="caption"
              tabular
              style={{ fontWeight: '500', color: pnlNum >= 0 ? c.up : c.down }}
            >
              {o.currency ? formatMoney(pnlNum, o.currency, { signed: true }) : ''}
            </AppText>
            <AppText variant="micro" color="muted">Gerçekleşen K/Z</AppText>
          </>
        ) : null}
      </View>
    </View>
  );
}

export default function OrdersScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const orders = useOrders();
  const cancel = useCancelOrder();
  const [tab, setTab] = useState<Tab>('pending');

  const all = orders.data ?? [];
  const pending = all.filter((o) => o.status === 'PENDING' || o.status === 'NEW');
  const history = all.filter((o) => o.status !== 'PENDING' && o.status !== 'NEW');

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg, paddingTop: insets.top }}>
      <View style={[styles.headerBlock, { borderBottomColor: theme.colors.border }]}>
        <AppText variant="title" style={{ letterSpacing: -0.24 }}>Emirler</AppText>
        <SegmentControl
          options={[
            { label: 'Bekleyen', value: 'pending' },
            { label: 'Geçmiş', value: 'history' },
          ]}
          value={tab}
          onChange={setTab}
          height={44}
        />
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl refreshing={orders.isFetching} onRefresh={() => orders.refetch()} />
        }
      >
        {orders.isLoading ? (
          <ActivityIndicator style={{ marginTop: 40 }} />
        ) : tab === 'pending' ? (
          pending.length === 0 ? (
            <Empty title="Bekleyen emrin yok" desc="Limit emirlerin gerçekleşene kadar burada görünür." />
          ) : (
            pending.map((o) => (
              <PendingRow key={o.id} o={o} onCancel={(id) => cancel.mutate(id)} />
            ))
          )
        ) : history.length === 0 ? (
          <Empty title="Geçmiş emrin yok" desc="Gerçekleşen, reddedilen ve iptal emirler burada görünür." />
        ) : (
          history.map((o) => <HistoryRow key={o.id} o={o} />)
        )}
      </ScrollView>
    </View>
  );
}

function Empty({ title, desc }: { title: string; desc: string }) {
  return (
    <View style={styles.empty}>
      <AppText variant="emphasis">{title}</AppText>
      <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>{desc}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  headerBlock: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 16,
    borderBottomWidth: 1,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  left: { gap: 4, minWidth: 0, flexShrink: 1 },
  sideRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, borderWidth: 1 },
  right: { alignItems: 'flex-end', justifyContent: 'space-between' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 24 },
});
