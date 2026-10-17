import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import Svg, { Path, Rect } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { Illustration } from '@/illustrations/themed-svg';
import { AppText } from '@/components/app-text';
import { Skeleton } from '@/components/skeleton';
import { useEntitlements, useInsight } from '@/api/hooks';
import { ProBadge } from '@/pro/pro-badge';
import { QuotaPips } from '@/pro/quota-pips';
import { proFeatureOf } from '@/pro/pro-error';
import { i18n, localeTag } from '@/i18n';
import { shortTime } from '@/format/date';
import { useTranslation } from 'react-i18next';

const DISCLAIMER = { ai: 'insight.disclaimerAi', rules: 'insight.disclaimerRules' } as const;

const TITLE = { ai: 'insight.titleAi', rules: 'insight.titleRules' } as const;

function formatGeneratedAt(iso: string): string {
  const date = new Date(iso);
  const time = shortTime(date);
  const today = new Date().toDateString() === date.toDateString();
  return today ? i18n.t('insight.today', { time }) : `${date.toLocaleDateString(localeTag(), { day: 'numeric', month: 'short' })} ${time}`;
}

export function InsightCard({ symbol }: { symbol: string | undefined }) {
  const theme = useTheme();
  const c = theme.colors;
  const { t } = useTranslation();
  const qc = useQueryClient();
  const entitlements = useEntitlements();
  const limited = entitlements.data?.limited === true;
  const cached = !!symbol && qc.getQueryData(['insight', symbol.toUpperCase()]) !== undefined;
  const [requested, setRequested] = useState(false);
  const run = !entitlements.isLoading && (!limited || requested || cached);
  const insight = useInsight(symbol, run);
  const quota = entitlements.data?.insights;
  const left = quota?.limit != null ? Math.max(0, quota.limit - quota.used) : null;
  const locked = proFeatureOf(insight.error) === 'AI' || (limited && !run && left === 0);

  useEffect(() => {
    if (requested && insight.isSuccess) qc.invalidateQueries({ queryKey: ['entitlements'] });
  }, [requested, insight.isSuccess, qc]);

  if (locked || (limited && !run && !entitlements.isLoading)) {
    return (
      <View style={[styles.card, { backgroundColor: c.surface, gap: 12 }]}>
        <View style={styles.gateHeader}>
          <Svg width={18} height={18} viewBox="0 0 20 20" fill="none" stroke={c.brandText} strokeWidth={1.8} strokeLinejoin="round">
            <Path d="M10 3l1.6 4.4L16 9l-4.4 1.6L10 15l-1.6-4.4L4 9l4.4-1.6z" />
          </Svg>
          <AppText variant="body" style={{ flex: 1, fontWeight: '600' }}>{t('pro.ai.title')}</AppText>
          {locked ? (
            <Svg width={16} height={16} viewBox="0 0 20 20" fill="none" stroke={c.muted} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M6.5 9V7a3.5 3.5 0 0 1 7 0v2M5 9h10v7.5H5z" />
            </Svg>
          ) : null}
        </View>
        {locked ? (
          <>
            <View style={styles.lockedRow}>
              <Illustration name="pro-locked-ai" style={{ width: 48 }} />
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <AppText variant="body" style={{ fontWeight: '600' }}>{t('pro.ai.usedTitle', { total: quota?.limit ?? 3 })}</AppText>
                <AppText variant="caption" color="muted" style={{ lineHeight: 18 }}>{t('pro.ai.usedBody')}</AppText>
              </View>
            </View>
            <Pressable style={[styles.gateButton, { borderColor: c.border, backgroundColor: c.bg }]} onPress={() => router.push('/(app)/pro')}>
              <AppText variant="body" color="brandText" style={{ fontWeight: '600' }}>{t('pro.explore')}</AppText>
            </Pressable>
          </>
        ) : (
          <>
            <AppText variant="body" color="muted" style={{ lineHeight: 21 }}>{t('pro.ai.desc')}</AppText>
            <Pressable style={[styles.gateButton, { borderColor: c.border, backgroundColor: c.bg }]} onPress={() => setRequested(true)}>
              <AppText variant="body" color="brandText" style={{ fontWeight: '600' }}>{t('pro.ai.analyze')}</AppText>
            </Pressable>
            {left !== null && quota?.limit != null ? (
              <View style={{ alignItems: 'center' }}>
                <QuotaPips left={left} total={quota.limit} label={t('pro.quota.aiLeft', { count: left })} />
              </View>
            ) : null}
          </>
        )}
        <AppText variant="caption" color="muted">{t('pro.ai.notAdvice')}</AppText>
      </View>
    );
  }

  if (insight.isLoading || entitlements.isLoading) {
    const bone = c.border;
    return (
      <View style={[styles.card, { backgroundColor: c.surface }]}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Skeleton width={30} height={30} radius={15} color={bone} />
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
          <Illustration name={data.source === 'ai' ? 'insight-ai' : 'insight-rules'} style={styles.icon} />
          <AppText variant="emphasis">{t(TITLE[data.source])}</AppText>
          {entitlements.data?.pro.active ? <ProBadge /> : null}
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
            {data.relatedLesson.locked ? t('insight.relatedLocked') : t('insight.related')}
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

      <AppText variant="caption" color="muted" style={{ lineHeight: 19 }}>{t(DISCLAIMER[data.source])}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 32, marginHorizontal: 16, marginBottom: 24, padding: 16, borderRadius: 16, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  icon: { width: 30 },
  para: { lineHeight: 22 },
  point: { flexDirection: 'row', gap: 10 },
  bullet: { width: 4, height: 4, borderRadius: 2, marginTop: 9 },
  lesson: { padding: 12, borderRadius: 12, gap: 4 },
  gateHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  lockedRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  gateButton: { height: 44, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  lessonRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
});
