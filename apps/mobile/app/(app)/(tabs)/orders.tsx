import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { formatNumber } from '@/format/money';
import { orders as mockOrders, type MockOrder } from '@/mock/data';

const CURRENCY = '₺';

type Tab = 'pending' | 'history';

function meta(o: MockOrder): string {
  const type = o.type === 'LIMIT' ? 'Limit' : 'Piyasa';
  const price = o.type === 'LIMIT' ? ` @ ${CURRENCY}${formatNumber(o.price)}` : '';
  return `${type} · ${o.qty} adet${price}`;
}

function sideLabel(side: MockOrder['side']) {
  return side === 'BUY' ? 'ALIŞ' : 'SATIŞ';
}

export default function OrdersScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('pending');
  const [orders, setOrders] = useState<MockOrder[]>(mockOrders);

  const pending = orders.filter((o) => o.status === 'PENDING');
  const history = orders.filter((o) => o.status !== 'PENDING');

  function cancel(id: string) {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status: 'CANCELLED' } : o)));
  }

  const statusLabel: Record<string, string> = {
    FILLED: 'Gerçekleşti',
    REJECTED: 'Reddedildi',
    CANCELLED: 'İptal edildi',
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={{ paddingTop: 8, paddingBottom: 12, gap: 16 }}>
        <AppText variant="title" style={{ paddingHorizontal: 16 }}>Emirler</AppText>
        <View style={{ paddingHorizontal: 16 }}>
          <View style={[styles.tabs, { backgroundColor: c.surface }]}>
            {(['pending', 'history'] as const).map((t) => {
              const selected = t === tab;
              const label = t === 'pending'
                ? `Bekleyen${pending.length ? ` · ${pending.length}` : ''}`
                : 'Geçmiş';
              return (
                <Pressable
                  key={t}
                  onPress={() => setTab(t)}
                  style={[styles.tab, selected ? [{ backgroundColor: c.raised }, theme.segmentShadow] : null]}
                >
                  <AppText variant="caption" tabular style={{ fontWeight: '500', color: selected ? c.text : c.muted }}>
                    {label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      <ScrollView style={{ borderTopWidth: 1, borderTopColor: c.border }}>
        {tab === 'pending' ? (
          pending.length === 0 ? (
            <Empty title="Bekleyen emrin yok" desc="Limit emirlerin gerçekleşene kadar burada görünür." />
          ) : (
            pending.map((o) => (
              <View key={o.id} style={[styles.row, { borderBottomColor: c.border }]}>
                <View style={styles.left}>
                  <View style={styles.sideRow}>
                    <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{o.sym}</AppText>
                    <View style={[styles.badge, { backgroundColor: c.surface }]}>
                      <AppText variant="micro" color="muted" style={{ fontWeight: '600', letterSpacing: 0.4 }}>
                        {sideLabel(o.side)}
                      </AppText>
                    </View>
                  </View>
                  <AppText variant="caption" color="muted" tabular>{meta(o)}</AppText>
                  <AppText variant="caption" color="muted" tabular>{o.time}</AppText>
                </View>
                <View style={styles.right}>
                  <AppText variant="bodyMedium" tabular style={{ fontWeight: '500' }}>
                    {CURRENCY}{formatNumber(o.qty * o.price)}
                  </AppText>
                  <Pressable onPress={() => cancel(o.id)} style={styles.cancelBtn} hitSlop={8}>
                    <AppText variant="bodyMedium" color="brandText">İptal et</AppText>
                  </Pressable>
                </View>
              </View>
            ))
          )
        ) : history.length === 0 ? (
          <Empty title="Geçmiş emrin yok" desc="Gerçekleşen, reddedilen ve iptal emirler burada görünür." />
        ) : (
          history.map((o) => {
            const done = o.status === 'FILLED';
            const statusColor = done ? c.text : c.muted;
            const amountColor = done ? c.text : c.muted;
            const hasPnl = o.realizedPnl != null;
            const pnl = o.realizedPnl ?? 0;
            return (
              <View key={o.id} style={[styles.row, { borderBottomColor: c.border }]}>
                <View style={styles.left}>
                  <View style={styles.sideRow}>
                    <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{o.sym}</AppText>
                    <View style={[styles.badge, { backgroundColor: c.surface }]}>
                      <AppText variant="micro" color="muted" style={{ fontWeight: '600', letterSpacing: 0.4 }}>
                        {sideLabel(o.side)}
                      </AppText>
                    </View>
                  </View>
                  <AppText variant="caption" color="muted" tabular>{meta(o)}</AppText>
                  <View style={styles.statusRow}>
                    <View style={[styles.dot, { backgroundColor: done ? c.brand : c.muted }]} />
                    <AppText variant="caption" style={{ color: statusColor, fontWeight: '500' }}>{statusLabel[o.status] ?? o.status}</AppText>
                    <AppText variant="caption" color="muted" tabular>· {o.time}</AppText>
                  </View>
                </View>
                <View style={[styles.right, { alignItems: 'flex-end', gap: 4 }]}>
                  <AppText variant="bodyMedium" tabular style={{ fontWeight: '500', color: amountColor }}>
                    {CURRENCY}{formatNumber(o.qty * o.price)}
                  </AppText>
                  {hasPnl ? (
                    <AppText variant="caption" tabular style={{ fontWeight: '500', color: pnl >= 0 ? c.up : c.down }}>
                      {pnl >= 0 ? '+' : '−'}{CURRENCY}{formatNumber(Math.abs(pnl))}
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

function Empty({ title, desc }: { title: string; desc: string }) {
  return (
    <View style={styles.empty}>
      <AppText variant="emphasis">{title}</AppText>
      <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>{desc}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', height: 40, borderRadius: 12, padding: 3, gap: 2 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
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
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  right: { alignItems: 'flex-end', justifyContent: 'space-between' },
  cancelBtn: { marginRight: -8, paddingHorizontal: 8, paddingVertical: 6 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 24 },
});
