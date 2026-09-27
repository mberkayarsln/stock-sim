import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { notifications as seed, type MockNotification, type NotificationKind } from '@/mock/data';

const FILTERS = [
  { value: 'all', label: 'Tümü' },
  { value: 'orders', label: 'Emirler' },
  { value: 'alerts', label: 'Uyarılar' },
] as const;

type Filter = (typeof FILTERS)[number]['value'];

function matches(kind: NotificationKind, f: Filter) {
  if (f === 'all') return true;
  if (f === 'orders') return kind === 'order' || kind === 'expired';
  return kind === 'alert' || kind === 'info';
}

function Icon({ kind, color }: { kind: NotificationKind; color: string }) {
  const p = { stroke: color, strokeWidth: 1.8, fill: 'none' as const, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (kind === 'order') return <Svg width={18} height={18} viewBox="0 0 20 20"><Path d="M4.5 10.5l3.5 3.5 7.5-8" {...p} /></Svg>;
  if (kind === 'alert') return <Svg width={18} height={18} viewBox="0 0 20 20"><Path d="M5 8a5 5 0 0110 0v4l1.5 2.5h-13L5 12z" {...p} /><Path d="M8 17h4" {...p} /></Svg>;
  if (kind === 'expired') return <Svg width={18} height={18} viewBox="0 0 20 20"><Circle cx={10} cy={10} r={7} {...p} /><Path d="M10 6v4l2.5 2" {...p} /></Svg>;
  return <Svg width={18} height={18} viewBox="0 0 20 20"><Path d="M3 15l4.5-5 3 3L17 6" {...p} /><Path d="M13 6h4v4" {...p} /></Svg>;
}

export default function NotificationsScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<MockNotification[]>(seed);
  const [filter, setFilter] = useState<Filter>('all');

  const unread = items.filter((n) => n.unread).length;
  const visible = items.filter((n) => matches(n.kind, filter));

  const groups = useMemo(() => {
    const order: string[] = [];
    const map = new Map<string, MockNotification[]>();
    for (const n of visible) {
      if (!map.has(n.group)) { map.set(n.group, []); order.push(n.group); }
      map.get(n.group)!.push(n);
    }
    return order.map((g) => ({ title: g, items: map.get(g)! }));
  }, [visible]);

  const iconStyle = (kind: NotificationKind) =>
    kind === 'expired' ? { bg: c.surface, color: c.muted } : { bg: c.brandSubtle, color: c.brandText };

  function open(id: string) {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} hitSlop={6}>
          <Svg width={22} height={22} viewBox="0 0 20 20" fill="none" stroke={c.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M16 10H4M9 5l-5 5 5 5" />
          </Svg>
        </Pressable>
        {unread > 0 ? (
          <Pressable onPress={() => setItems((prev) => prev.map((n) => ({ ...n, unread: false })))} style={styles.readAll} hitSlop={6}>
            <AppText variant="bodyMedium" color="brandText">Tümünü okundu say</AppText>
          </Pressable>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ paddingHorizontal: 16, paddingTop: 8, gap: 4 }}>
          <AppText style={styles.bigTitle}>Bildirimler</AppText>
          <AppText variant="body" color="muted" tabular>{unread > 0 ? `${unread} okunmamış` : 'Hepsi okundu'}</AppText>
        </View>

        <View style={{ paddingHorizontal: 16, paddingTop: 20, paddingBottom: 4 }}>
          <View style={[styles.seg, { backgroundColor: c.surface }]}>
            {FILTERS.map((f) => {
              const selected = f.value === filter;
              return (
                <Pressable
                  key={f.value}
                  onPress={() => setFilter(f.value)}
                  style={[styles.segBtn, selected ? [{ backgroundColor: c.raised }, theme.segmentShadow] : null]}
                >
                  <AppText variant="caption" style={{ fontWeight: '500', color: selected ? c.text : c.muted }}>{f.label}</AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {groups.length > 0 ? (
          groups.map((g) => (
            <View key={g.title}>
              <AppText variant="caption" color="muted" style={styles.groupTitle}>{g.title}</AppText>
              {g.items.map((n) => {
                const ic = iconStyle(n.kind);
                return (
                  <Pressable key={n.id} style={styles.rowWrap} onPress={() => open(n.id)}>
                    <View style={[styles.avatar, { backgroundColor: ic.bg }]}>
                      <Icon kind={n.kind} color={ic.color} />
                    </View>
                    <View style={[styles.rowInner, { borderBottomColor: c.border }]}>
                      <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                        <AppText variant="bodyMedium" style={{ fontWeight: n.unread ? '600' : '500' }}>{n.title}</AppText>
                        <AppText variant="caption" color="muted" tabular>{n.body}</AppText>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 8, paddingTop: 2 }}>
                        <AppText variant="caption" color="muted" tabular>{n.time}</AppText>
                        {n.unread ? <View style={[styles.dot, { backgroundColor: c.brand }]} /> : <View style={styles.dot} />}
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))
        ) : (
          <View style={styles.empty}>
            <AppText variant="emphasis">Bildirim yok</AppText>
            <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>Yeni hareketler burada görünür.</AppText>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 4, paddingRight: 8, paddingTop: 4 },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  readAll: { height: 44, paddingHorizontal: 8, justifyContent: 'center' },
  bigTitle: { fontSize: 28, fontWeight: '600', letterSpacing: -0.28 },
  seg: { flexDirection: 'row', height: 36, borderRadius: 10, padding: 3, gap: 2 },
  segBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 7 },
  groupTitle: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 6, fontWeight: '500' },
  rowWrap: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingHorizontal: 16 },
  avatar: { width: 40, height: 40, borderRadius: 20, marginTop: 12, alignItems: 'center', justifyContent: 'center' },
  rowInner: { flex: 1, flexDirection: 'row', gap: 12, paddingVertical: 12, borderBottomWidth: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 24 },
});
