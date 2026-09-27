import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { formatNumber } from '@/format/money';
import { account, currencyRows, positions, user, watchlistIds } from '@/mock/data';

export default function HomeScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();

  const invested = positions.reduce((s, p) => s + p.qty * p.price, 0);
  const equity = account.cashTRY + invested;
  const pnl = equity - account.startingCash;
  const pnlPct = (pnl / account.startingCash) * 100;

  const full = formatNumber(equity);
  const [intPart, decPart] = full.split(',');

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={styles.top}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={[styles.avatar, { backgroundColor: c.brandSubtle }]}>
              <AppText variant="caption" color="brandText" style={{ fontWeight: '600' }}>
                {user.initials}
              </AppText>
            </View>
            <AppText variant="emphasis">Merhaba, {user.name}</AppText>
          </View>
          <Pressable style={styles.bell} onPress={() => router.push('/(app)/notifications')} hitSlop={6}>
            <Svg width={20} height={20} viewBox="0 0 20 20" fill="none" stroke={c.text} strokeWidth={1.8} strokeLinejoin="round">
              <Path d="M5 8a5 5 0 0110 0v4l1.5 2.5h-13L5 12z" />
              <Path d="M8 17h4" />
            </Svg>
            <View style={[styles.dot, { backgroundColor: c.brand, borderColor: c.bg }]} />
          </Pressable>
        </View>

        <View style={styles.equity}>
          <AppText variant="caption" color="muted">Sanal hesap değeri</AppText>
          <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
            <AppText style={[styles.big, { color: c.text }]} tabular>{CURRENCY}{intPart}</AppText>
            <AppText style={[styles.big, { color: c.muted }]} tabular>,{decPart}</AppText>
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <AppText variant="caption" tabular style={{ fontWeight: '500', color: pnl >= 0 ? c.up : c.down }}>
              {pnl >= 0 ? '+' : '−'}{CURRENCY}{formatNumber(Math.abs(pnl))} (%{formatNumber(Math.abs(pnlPct))})
            </AppText>
            <AppText variant="caption" color="muted">· Başlangıçtan beri</AppText>
          </View>
        </View>

        <View style={{ paddingHorizontal: 8, gap: 2 }}>
          {currencyRows.map((cr) => (
            <View key={cr.code} style={styles.ccyRow}>
              <View style={[styles.ccyBadge, { backgroundColor: c.surface }]}>
                <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{cr.sym}</AppText>
              </View>
              <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                <AppText variant="bodyMedium" style={{ fontWeight: '500' }}>{cr.code}</AppText>
                <AppText variant="caption" color="muted" tabular>{cr.sub}</AppText>
              </View>
              <AppText variant="bodyMedium" tabular style={{ fontWeight: '500' }}>
                {cr.sym}{formatNumber(cr.value)}
              </AppText>
            </View>
          ))}
        </View>

        <AppText variant="emphasis" tabular style={styles.secTitle}>
          Varlıklarım · {positions.length}
        </AppText>
        <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
          {positions.map((p) => {
            const value = p.qty * p.price;
            const pPnl = (p.price - p.avgCost) * p.qty;
            return (
              <Pressable
                key={p.id}
                style={[styles.posRow, { borderBottomColor: c.border }]}
                onPress={() => router.push(`/(app)/instrument/${p.id}`)}
              >
                <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                  <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{p.sym}</AppText>
                  <AppText variant="caption" color="muted" tabular numberOfLines={1}>
                    {p.qty} adet · ort. {CURRENCY}{formatNumber(p.avgCost)}
                  </AppText>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <AppText variant="bodyMedium" tabular style={{ fontWeight: '500' }}>
                    {CURRENCY}{formatNumber(value)}
                  </AppText>
                  <AppText variant="caption" tabular style={{ fontWeight: '500', color: pPnl >= 0 ? c.up : c.down }}>
                    {pPnl >= 0 ? '+' : '−'}{CURRENCY}{formatNumber(Math.abs(pPnl))}
                  </AppText>
                </View>
              </Pressable>
            );
          })}
        </View>

        <AppText variant="emphasis" style={[styles.secTitle, { paddingTop: 28 }]}>Listeler</AppText>
        <View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.border }}>
          <Pressable style={styles.listRow} onPress={() => router.push('/(app)/watchlist')}>
            <View style={[styles.listIcon, { backgroundColor: c.surface }]}>
              <Svg width={20} height={20} viewBox="0 0 20 20" fill="none" stroke={c.brandText} strokeWidth={1.8} strokeLinejoin="round">
                <Path d="M10 3l2.1 4.4 4.9.6-3.6 3.3.9 4.8L10 13.8 5.7 16.1l.9-4.8L3 8l4.9-.6z" />
              </Svg>
            </View>
            <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
              <AppText variant="bodyMedium" style={{ fontWeight: '500' }}>Takip ettiklerim</AppText>
              <AppText variant="caption" color="muted" tabular>{watchlistIds.length} hisse</AppText>
            </View>
            <AppText style={{ fontSize: 20, color: c.muted }}>›</AppText>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const CURRENCY = '₺';

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 16,
    paddingRight: 8,
    paddingTop: 4,
  },
  avatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  bell: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 11, right: 12, width: 7, height: 7, borderRadius: 4, borderWidth: 1.5 },
  equity: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 16, gap: 6 },
  big: { fontSize: 40, fontWeight: '600', letterSpacing: -0.8, lineHeight: 44 },
  ccyRow: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 60, paddingHorizontal: 8 },
  ccyBadge: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  secTitle: { paddingHorizontal: 16, paddingTop: 24, paddingBottom: 8 },
  posRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  listIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
