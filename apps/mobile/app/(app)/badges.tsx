import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { useEducationOverview, useOrders, usePositions } from '@/api/hooks';

interface Badge {
  name: string;
  sub: string;
}

const LEVEL_BADGES = [
  'Temeller',
  'Portföy bilinci',
  'Grafik okuru',
  'Temel analist',
  'Piyasa bilgisi',
  'Makro gözlemci',
  'Risk yöneticisi',
  'Soğukkanlı',
];

const BADGES: Badge[] = [
  { name: 'İlk adım', sub: 'İlk ders tamamlandı' },
  ...LEVEL_BADGES.map((name, i) => ({ name, sub: `Seviye ${i + 1} tamamlandı` })),
  { name: 'İlk emir', sub: 'İlk emir gerçekleşti' },
  { name: 'Sabırlı alıcı', sub: 'İlk limit alış gerçekleşti' },
  { name: 'Çeşitlendirici', sub: '3 farklı hissede pozisyon' },
  { name: '7 gün', sub: '7 günlük öğrenme serisi' },
  { name: '30 gün', sub: '30 günlük öğrenme serisi' },
];

export default function BadgesScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const overview = useEducationOverview();
  const data = overview.data;
  const orders = useOrders().data ?? [];
  const positions = usePositions().data ?? [];

  const levelDone = (n: number) => {
    const lv = data?.levels.find((l) => l.n === n);
    return !!lv && lv.lessonCount > 0 && lv.completedCount === lv.lessonCount;
  };
  const streak = data?.streak ?? 0;

  const filled = orders.filter((o) => o.status === 'FILLED');
  const earnedFlags = [
    (data?.completedCount ?? 0) > 0,
    ...LEVEL_BADGES.map((_, i) => levelDone(i + 1)),
    filled.length > 0,
    filled.some((o) => o.side === 'BUY' && o.type === 'LIMIT'),
    positions.filter((p) => Number(p.quantity) > 0).length >= 3,
    streak >= 7,
    streak >= 30,
  ];
  const earnedCount = earnedFlags.filter(Boolean).length;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.nav}>
        <Pressable onPress={() => router.back()} hitSlop={6} style={styles.back}>
          <AppText style={{ fontSize: 28, color: c.brandText, lineHeight: 30 }}>‹</AppText>
        </Pressable>
        <AppText variant="emphasis" style={{ textAlign: 'center' }}>Rozetler</AppText>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 20 }}>
        <AppText variant="body" color="muted" style={{ lineHeight: 22 }}>
          <AppText variant="body" tabular style={{ fontWeight: '600' }}>{earnedCount} / {BADGES.length}</AppText> rozet. Rozetler öğrenmeyi ve sağlıklı davranışı ödüllendirir; kâr veya işlem sayısı için rozet yok.
        </AppText>
        <View style={styles.grid}>
          {BADGES.map((b, i) => {
            const earned = earnedFlags[i];
            return (
              <View key={b.name} style={styles.badge}>
                <View style={[styles.medal, { backgroundColor: earned ? c.brandSubtle : c.surface, borderColor: earned ? c.brand : c.border }]}>
                  <Svg width={26} height={26} viewBox="0 0 20 20" fill="none" stroke={earned ? c.brandText : c.muted} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round">
                    <Path d="M10 3l2 4 4 .5-3 3 .8 4L10 12.5 6.2 14.5 7 10.5 4 7.5 8 7z" />
                  </Svg>
                </View>
                <View style={{ gap: 2 }}>
                  <AppText variant="caption" style={{ fontWeight: '600', textAlign: 'center', color: earned ? c.text : c.muted }}>{b.name}</AppText>
                  <AppText variant="micro" color="muted" style={{ textAlign: 'center', fontWeight: '400' }}>{b.sub}</AppText>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  back: { width: 44, height: 44, alignItems: 'flex-start', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 20 },
  badge: { width: '33.33%', alignItems: 'center', gap: 8, paddingHorizontal: 6 },
  medal: { width: 64, height: 64, borderRadius: 32, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
