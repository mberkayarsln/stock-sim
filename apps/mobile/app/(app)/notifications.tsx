import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from '@/api/hooks';
import { NotificationKind, NotificationView } from '@/api/types';
import { ListRowSkeleton } from '@/components/skeleton';
import { shortDate, shortTime } from '@/format/date';
import { useTranslation } from 'react-i18next';

const FILTERS = [
  { value: 'all', label: 'notifications.filterAll' },
  { value: 'orders', label: 'notifications.filterOrders' },
  { value: 'alerts', label: 'notifications.filterAlerts' },
] as const;

type Filter = (typeof FILTERS)[number]['value'];

function matches(kind: NotificationKind, f: Filter) {
  if (f === 'all') return true;
  if (f === 'orders') return kind === 'order' || kind === 'expired';
  return kind === 'alert' || kind === 'info' || kind === 'leaderboard';
}

const DAY = 24 * 60 * 60 * 1000;

function groupFor(iso: string): string {
  const age = Date.now() - new Date(iso).getTime();
  if (age < DAY) return 'notifications.groupToday';
  if (age < 7 * DAY) return 'notifications.groupWeek';
  return 'notifications.groupEarlier';
}

function timeFor(iso: string): string {
  const d = new Date(iso);
  return Date.now() - d.getTime() < DAY ? shortTime(d) : shortDate(d);
}

function Icon({ kind, color }: { kind: NotificationKind; color: string }) {
  const p = { stroke: color, strokeWidth: 1.8, fill: 'none' as const, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (kind === 'order') return <Svg width={18} height={18} viewBox="0 0 20 20"><Path d="M4.5 10.5l3.5 3.5 7.5-8" {...p} /></Svg>;
  if (kind === 'alert') return <Svg width={18} height={18} viewBox="0 0 20 20"><Path d="M5 8a5 5 0 0110 0v4l1.5 2.5h-13L5 12z" {...p} /><Path d="M8 17h4" {...p} /></Svg>;
  if (kind === 'leaderboard') return <Svg width={18} height={18} viewBox="0 0 20 20"><Path d="M4 16V10M10 16V5M16 16v-8" {...p} /></Svg>;
  if (kind === 'expired') return <Svg width={18} height={18} viewBox="0 0 20 20"><Circle cx={10} cy={10} r={7} {...p} /><Path d="M10 6v4l2.5 2" {...p} /></Svg>;
  return <Svg width={18} height={18} viewBox="0 0 20 20"><Path d="M3 15l4.5-5 3 3L17 6" {...p} /><Path d="M13 6h4v4" {...p} /></Svg>;
}

export default function NotificationsScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const notificationsQ = useNotifications();
  const markAll = useMarkAllNotificationsRead();
  const markOne = useMarkNotificationRead();
  const [filter, setFilter] = useState<Filter>('all');
  const { t } = useTranslation();

  const items = notificationsQ.data ?? [];
  const unread = items.filter((n) => !n.read).length;
  const visible = items.filter((n) => matches(n.kind, filter));

  const groups = useMemo(() => {
    const order: string[] = [];
    const map = new Map<string, NotificationView[]>();
    for (const n of visible) {
      const g = groupFor(n.createdAt);
      if (!map.has(g)) { map.set(g, []); order.push(g); }
      map.get(g)!.push(n);
    }
    return order.map((g) => ({ title: g, items: map.get(g)! }));
  }, [visible]);

  const iconStyle = (kind: NotificationKind) =>
    kind === 'expired' ? { bg: c.surface, color: c.muted } : { bg: c.brandSubtle, color: c.brandText };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} hitSlop={6}>
          <Svg width={22} height={22} viewBox="0 0 20 20" fill="none" stroke={c.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M16 10H4M9 5l-5 5 5 5" />
          </Svg>
        </Pressable>
        {unread > 0 ? (
          <Pressable onPress={() => markAll.mutate()} style={styles.readAll} hitSlop={6}>
            <AppText variant="bodyMedium" color="brandText">{t('notifications.markAll')}</AppText>
          </Pressable>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ paddingHorizontal: 16, paddingTop: 8, gap: 4 }}>
          <AppText style={styles.bigTitle}>{t('notifications.title')}</AppText>
          <AppText variant="body" color="muted" tabular>{unread > 0 ? t('notifications.unread', { n: unread }) : t('notifications.allRead')}</AppText>
        </View>

        <View style={{ paddingHorizontal: 16, paddingTop: 20, paddingBottom: 4 }}>
          <View style={[styles.seg, { backgroundColor: c.surface }]}>
            {FILTERS.map((f) => {
              const selected = f.value === filter;
              return (
                <Pressable key={f.value} onPress={() => setFilter(f.value)} style={[styles.segBtn, selected ? [{ backgroundColor: c.raised }, theme.segmentShadow] : null]}>
                  <AppText variant="caption" style={{ fontWeight: '500', color: selected ? c.text : c.muted }}>{t(f.label)}</AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {notificationsQ.isLoading ? (
          <ListRowSkeleton count={5} />
        ) : groups.length > 0 ? (
          groups.map((g) => (
            <View key={g.title}>
              <AppText variant="caption" color="muted" style={styles.groupTitle}>{t(g.title as never)}</AppText>
              {g.items.map((n) => {
                const ic = iconStyle(n.kind);
                return (
                  <Pressable key={n.id} style={styles.rowWrap} onPress={() => {
                    if (!n.read) markOne.mutate(n.id);
                    if (n.kind === 'leaderboard') router.push('/(app)/leaderboard');
                  }}>
                    <View style={[styles.avatar, { backgroundColor: ic.bg }]}>
                      <Icon kind={n.kind} color={ic.color} />
                    </View>
                    <View style={[styles.rowInner, { borderBottomColor: c.border }]}>
                      <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                        <AppText variant="bodyMedium" style={{ fontWeight: n.read ? '500' : '600' }}>{n.title}</AppText>
                        <AppText variant="caption" color="muted" tabular>{n.body}</AppText>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 8, paddingTop: 2 }}>
                        <AppText variant="caption" color="muted" tabular>{timeFor(n.createdAt)}</AppText>
                        {!n.read ? <View style={[styles.dot, { backgroundColor: c.brand }]} /> : <View style={styles.dot} />}
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))
        ) : (
          <View style={styles.empty}>
            <AppText variant="emphasis">{t('notifications.empty')}</AppText>
            <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>{t('notifications.emptyDesc')}</AppText>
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
