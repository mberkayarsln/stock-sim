import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { Illustration } from '@/illustrations/themed-svg';
import { AppText } from '@/components/app-text';
import { ListRowSkeleton } from '@/components/skeleton';
import { useEducationOverview } from '@/api/hooks';
import { LessonListItem, LevelView } from '@/api/types';
import { useTranslation } from 'react-i18next';
import { TipCard } from '@/components/tip-card';
import { StreakCard } from '@/components/streak-card';
import { ProBadge } from '@/pro/pro-badge';
import { ProMilestone } from '@/pro/pro-milestone';
import { useProGate } from '@/pro/pro-gate';

const MILESTONE_KEY = 'pro.milestoneSeen';

export default function LearnScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const overview = useEducationOverview();
  const [expanded, setExpanded] = useState<number | null>(1);
  const { t } = useTranslation();

  const data = overview.data;
  const openProGate = useProGate((s) => s.open);
  const [milestone, setMilestone] = useState(false);
  const proLevels = (data?.levels ?? []).filter((lv) => lv.pro);
  const invite = !!data?.continue?.pro;

  useEffect(() => {
    if (!invite) return;
    AsyncStorage.getItem(MILESTONE_KEY)
      .then((seen) => {
        if (!seen) setMilestone(true);
      })
      .catch(() => undefined);
  }, [invite]);

  const closeMilestone = () => {
    setMilestone(false);
    AsyncStorage.setItem(MILESTONE_KEY, '1').catch(() => undefined);
  };

  function openProLevel(level: LevelView) {
    openProGate('LESSONS', { level: { n: level.n, title: level.title, lessons: level.lessonCount } });
  }

  function openLesson(l: LessonListItem, level: LevelView) {
    if (l.pro) {
      openProLevel(level);
      return;
    }
    if (l.locked) return;
    const taskPending = l.completed && l.hasTask && !l.taskCompleted;
    router.push(taskPending ? `/(app)/lesson/${l.id}?step=task` : `/(app)/lesson/${l.id}`);
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={styles.head}>
          <AppText variant="title">{t('learn.title')}</AppText>
        </View>

        <TipCard screen="learn" style={{ marginHorizontal: 16, marginBottom: 8 }} />

        {overview.isLoading ? (
          <ListRowSkeleton count={5} />
        ) : data ? (
          <>
            <StreakCard program={data.program} onUnlock={() => overview.refetch()} />
            <AppText variant="caption" color="muted" style={styles.completed}>{t('learn.completed', { done: data.completedCount, total: data.totalCount })}</AppText>

            {data.continue?.pro ? (
              <View style={[styles.continueCard, { backgroundColor: c.surface }]}>
                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                  <Illustration name="pro-milestone" style={{ width: 56 }} />
                  <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                    <AppText variant="emphasis">{t('pro.milestone.title')}</AppText>
                    <AppText variant="body" color="muted" style={{ lineHeight: 21 }}>
                      {t('pro.milestone.invite', { n: proLevels[0]?.n ?? 6, title: proLevels[0]?.title ?? '' })}
                    </AppText>
                  </View>
                </View>
                <Pressable style={[styles.continueBtn, { backgroundColor: c.brand }]} onPress={() => router.push('/(app)/pro')}>
                  <AppText variant="bodyMedium" style={{ fontWeight: '600', color: '#FFFFFF' }}>{t('pro.explore')}</AppText>
                </Pressable>
              </View>
            ) : data.continue ? (
              <View style={[styles.continueCard, { backgroundColor: c.surface }]}>
                <View style={{ gap: 4 }}>
                  <AppText variant="caption" color="muted">{t('learn.continueMeta', { level: data.continue.levelTitle, code: data.continue.code })}</AppText>
                  <AppText variant="section">{data.continue.title}</AppText>
                  <AppText variant="body" color="muted">{data.continue.goal}</AppText>
                </View>
                <Pressable style={[styles.continueBtn, { backgroundColor: c.brand }]} onPress={() => router.push(`/(app)/lesson/${data.continue!.lessonId}`)}>
                  <AppText variant="bodyMedium" style={{ fontWeight: '600', color: '#FFFFFF' }}>{t('learn.continue')}</AppText>
                </Pressable>
              </View>
            ) : null}

            <AppText variant="emphasis" style={styles.secTitle}>{t('learn.levels')}</AppText>
            <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
              {data.levels.map((lv) => (
                <LevelRow
                  key={lv.n}
                  level={lv}
                  open={expanded === lv.n}
                  onToggle={() => (lv.pro && lv.locked ? openProLevel(lv) : setExpanded(expanded === lv.n ? null : lv.n))}
                  onLesson={(l) => openLesson(l, lv)}
                />
              ))}
            </View>

            <AppText variant="caption" color="muted" style={{ paddingHorizontal: 16, paddingTop: 20 }}>{t('common.notAdvice')}</AppText>
          </>
        ) : null}
      </ScrollView>
      <ProMilestone visible={milestone} next={proLevels.slice(0, 3)} remaining={Math.max(0, proLevels.length - 3)} onClose={closeMilestone} />
    </View>
  );
}

const LEVEL_ICONS = 16;

function LevelRow({ level, open, onToggle, onLesson }: { level: LevelView; open: boolean; onToggle: () => void; onLesson: (l: LessonListItem) => void }) {
  const theme = useTheme();
  const c = theme.colors;
  const canOpen = !level.soon && (!level.locked || !!level.pro);
  const { t } = useTranslation();

  return (
    <View style={{ borderBottomWidth: 1, borderBottomColor: c.border }}>
      <Pressable style={styles.levelRow} onPress={() => canOpen && onToggle()}>
        {level.n <= LEVEL_ICONS ? (
          <Illustration name={`level-${level.n}`} style={[styles.levelIcon, canOpen ? null : styles.levelIconMuted]} />
        ) : (
          <View style={[styles.levelNum, { backgroundColor: c.surface }]}>
            <AppText variant="bodyMedium" color="muted" tabular style={{ fontWeight: '600' }}>{level.n}</AppText>
          </View>
        )}
        <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
          <AppText variant="bodyMedium" style={{ fontWeight: '500' }}>{level.title}</AppText>
          <AppText variant="caption" color="muted">{level.soon ? level.sub : t('learn.levelProgress', { done: level.completedCount, total: level.lessonCount, sub: level.sub })}</AppText>
        </View>
        {level.soon ? (
          <View style={[styles.soon, { backgroundColor: c.surface }]}>
            <AppText variant="micro" color="muted">{t('learn.soon')}</AppText>
          </View>
        ) : level.pro ? (
          <ProBadge />
        ) : level.locked ? (
          <LockIcon color={c.muted} />
        ) : (
          <AppText style={{ fontSize: 14, color: c.muted }}>{open ? '▲' : '▼'}</AppText>
        )}
      </Pressable>

      {open && canOpen && !(level.pro && level.locked) ? (
        <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
          {level.lessons.map((l) => {
            const taskPending = l.completed && l.hasTask && !l.taskCompleted;
            const fullyDone = l.completed && !taskPending;
            return (
              <Pressable key={l.id} style={styles.lessonRow} onPress={() => onLesson(l)} disabled={l.locked && !l.pro}>
                <View style={[styles.lessonDot, { borderColor: l.completed || l.current ? c.brand : c.border, backgroundColor: fullyDone ? c.brand : 'transparent' }]}>
                  {fullyDone ? (
                    <Svg width={10} height={10} viewBox="0 0 20 20" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><Path d="M4.5 10.5l3.5 3.5 7.5-8" /></Svg>
                  ) : taskPending ? (
                    <Svg width={10} height={10} viewBox="0 0 20 20" fill="none" stroke={c.brand} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><Path d="M4.5 10.5l3.5 3.5 7.5-8" /></Svg>
                  ) : l.current ? (
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.brand }} />
                  ) : null}
                </View>
                <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                  <AppText variant="body" style={{ color: l.locked ? c.muted : c.text }}>
                    <AppText variant="body" color="muted" tabular>{l.code}</AppText>  {l.title}
                  </AppText>
                  <AppText variant="caption" color="muted" tabular>{t('common.minutes', { n: l.duration })}</AppText>
                </View>
                {l.pro ? <ProBadge /> : l.locked ? <LockIcon color={c.muted} /> : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

function LockIcon({ color }: { color: string }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth={2}>
      <Rect x={4} y={9} width={12} height={8} rx={2} />
      <Path d="M7 9V6.5a3 3 0 0 1 6 0V9" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 52, paddingLeft: 16, paddingRight: 8, paddingTop: 8 },
  completed: { paddingHorizontal: 16, paddingTop: 10 },
  continueCard: { marginHorizontal: 16, marginTop: 20, padding: 16, borderRadius: 16, gap: 12 },
  continueBtn: { height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  secTitle: { paddingHorizontal: 16, paddingTop: 28, paddingBottom: 8 },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 16, paddingVertical: 10 },
  levelIcon: { width: 40 },
  levelIconMuted: { opacity: 0.45 },
  levelNum: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  soon: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  lessonRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingLeft: 10 },
  lessonDot: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
