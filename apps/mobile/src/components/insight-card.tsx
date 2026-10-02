import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Path, Rect } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { Skeleton } from '@/components/skeleton';
import { useInsight } from '@/api/hooks';

const DISCLAIMER = {
  ai: 'Yapay zekâ tarafından üretildi, hata içerebilir. Yatırım tavsiyesi değildir; al veya sat önerisi vermez.',
  rules: 'Piyasa verisinden otomatik üretildi. Yatırım tavsiyesi değildir; al veya sat önerisi vermez.',
};

const TITLE = { ai: 'AI analizi', rules: 'Piyasa özeti' };

function formatGeneratedAt(iso: string): string {
  const date = new Date(iso);
  const time = date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const today = new Date().toDateString() === date.toDateString();
  return today ? `Bugün ${time}` : `${date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })} ${time}`;
}

export function InsightCard({ symbol }: { symbol: string | undefined }) {
  const theme = useTheme();
  const c = theme.colors;
  const insight = useInsight(symbol);

  if (insight.isLoading) {
    const bone = c.border;
    return (
      <View style={[styles.card, { backgroundColor: c.surface }]}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Skeleton width={28} height={28} radius={8} color={bone} />
            <Skeleton width={96} height={17} color={bone} />
          </View>
          <Skeleton width={72} height={13} color={bone} />
        </View>

        <View style={{ gap: 8 }}>
          <Skeleton height={14} color={bone} />
          <Skeleton width="70%" height={14} color={bone} />
        </View>

        <View style={{ gap: 12 }}>
          {(['88%', '76%', '64%'] as const).map((w) => (
            <View key={w} style={[styles.point, { alignItems: 'center' }]}>
              <View style={[styles.bullet, { backgroundColor: bone, marginTop: 0 }]} />
              <Skeleton width={w} height={14} color={bone} />
            </View>
          ))}
        </View>

        <View style={[styles.lesson, { backgroundColor: c.bg, gap: 8 }]}>
          <Skeleton width={64} height={12} color={bone} />
          <Skeleton width={140} height={15} color={bone} />
        </View>

        <View style={{ gap: 6 }}>
          <Skeleton height={12} color={bone} />
          <Skeleton width="55%" height={12} color={bone} />
        </View>
      </View>
    );
  }

  const data = insight.data;
  if (!data) {
    return null;
  }

  return (
    <View style={[styles.card, { backgroundColor: c.surface }]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={[styles.icon, { backgroundColor: c.brandSubtle }]}>
            <Svg width={16} height={16} viewBox="0 0 20 20" fill="none" stroke={c.brandText} strokeWidth={1.8} strokeLinejoin="round">
              <Path d="M10 2.5l1.8 4.7 4.7 1.8-4.7 1.8L10 15.5l-1.8-4.7L3.5 9l4.7-1.8z" />
            </Svg>
          </View>
          <AppText variant="emphasis">{TITLE[data.source]}</AppText>
        </View>
        <AppText variant="caption" color="muted" tabular>{formatGeneratedAt(data.generatedAt)}</AppText>
      </View>

      <AppText variant="body" style={styles.para}>{data.summary}</AppText>

      <View style={{ gap: 8 }}>
        {data.points.map((p) => (
          <View key={p.label} style={styles.point}>
            <View style={[styles.bullet, { backgroundColor: c.muted }]} />
            <AppText variant="body" style={[styles.para, { flex: 1 }]}>
              <AppText variant="body" style={{ fontWeight: '600' }}>{p.label}:</AppText> {p.text}
            </AppText>
          </View>
        ))}
      </View>

      {data.relatedLesson ? (
        <Pressable
          style={[styles.lesson, { backgroundColor: c.bg }]}
          disabled={data.relatedLesson.locked}
          onPress={() => router.push(`/(app)/lesson/${data.relatedLesson!.id}`)}
        >
          <AppText variant="caption" color="muted">
            {data.relatedLesson.locked ? 'İlgili ders · önceki dersler tamamlandığında açılır' : 'İlgili ders'}
          </AppText>
          <View style={styles.lessonRow}>
            <AppText variant="bodyMedium" color={data.relatedLesson.locked ? 'muted' : 'text'}>
              {data.relatedLesson.code} {data.relatedLesson.title}
            </AppText>
            {data.relatedLesson.locked ? (
              <Svg width={16} height={16} viewBox="0 0 20 20" fill="none" stroke={c.muted} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <Rect x={4.5} y={9} width={11} height={8} rx={2} />
                <Path d="M7 9V6.5a3 3 0 016 0V9" />
              </Svg>
            ) : (
              <Svg width={16} height={16} viewBox="0 0 20 20" fill="none" stroke={c.muted} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M7 4l6 6-6 6" />
              </Svg>
            )}
          </View>
        </Pressable>
      ) : null}

      <AppText variant="caption" color="muted" style={{ lineHeight: 19 }}>{DISCLAIMER[data.source]}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 32, marginHorizontal: 16, marginBottom: 24, padding: 16, borderRadius: 16, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  icon: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  para: { lineHeight: 22 },
  point: { flexDirection: 'row', gap: 10 },
  bullet: { width: 4, height: 4, borderRadius: 2, marginTop: 9 },
  lesson: { padding: 12, borderRadius: 12, gap: 4 },
  lessonRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
});
