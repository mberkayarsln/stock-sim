import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { useCompleteLesson, useLesson, useWatchlist } from '@/api/hooks';
import { proFeatureOf } from '@/pro/pro-error';
import { errorHaptic } from '@/haptics';
import { resetAndPush, resetTo } from '@/navigation';
import { LessonCard, QuizQuestion, LessonTask } from '@/api/types';
import { useTaskGuide } from '@/guide/task-guide';
import { LessonVisual } from '@/lesson-visuals/lesson-visual';
import { Illustration } from '@/illustrations/themed-svg';
import { useTranslation } from 'react-i18next';

type Step =
  | { kind: 'card'; card: LessonCard }
  | { kind: 'quiz'; quiz: QuizQuestion; index: number; total: number }
  | { kind: 'task'; task: LessonTask };

const TAB_ROUTE = {
  home: '/(app)/(tabs)/home',
  discover: '/(app)/(tabs)/discover',
  orders: '/(app)/(tabs)/orders',
} as const;

const MILESTONE_DAYS = 14;

export default function LessonScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string; step?: string }>();
  const id = params.id;
  const lessonQ = useLesson(id);
  const complete = useCompleteLesson();
  const watchlist = useWatchlist();
  const startGuide = useTaskGuide((s) => s.start);

  const [stepIndex, setStepIndex] = useState(0);
  const [pick, setPick] = useState<{ step: number; option: number } | null>(null);
  const [done, setDone] = useState(false);

  const detail = lessonQ.data;
  const steps: Step[] = useMemo(() => {
    if (!detail) return [];
    const s: Step[] = detail.cards.map((card) => ({ kind: 'card', card }));
    detail.quiz.forEach((quiz, i) => s.push({ kind: 'quiz', quiz, index: i, total: detail.quiz.length }));
    if (detail.task) s.push({ kind: 'task', task: detail.task });
    return s;
  }, [detail]);

  const review = detail?.completed ?? false;

  useEffect(() => {
    if (params.step === 'task' && steps.length > 0 && steps[steps.length - 1].kind === 'task') {
      setStepIndex(steps.length - 1);
    }
  }, [params.step, steps]);

  const current = steps[stepIndex];
  const selected =
    review && current?.kind === 'quiz' ? current.quiz.correct : pick?.step === stepIndex ? pick.option : null;
  const answered = selected !== null;

  if (!detail && lessonQ.isError && proFeatureOf(lessonQ.error) === 'LESSONS') {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 16 }}>
        <Illustration name="pro-locked-lessons" style={{ width: 112 }} />
        <AppText variant="emphasis" style={{ textAlign: 'center' }}>{t('pro.lock.lessonsTitle')}</AppText>
        <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>{t('pro.lock.lessonsBody')}</AppText>
        <Pressable style={[styles.primary, { backgroundColor: c.brand, alignSelf: 'stretch' }]} onPress={() => router.replace('/(app)/pro')}>
          <AppText variant="bodyMedium" style={{ color: '#fff', fontWeight: '600' }}>{t('pro.explore')}</AppText>
        </Pressable>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <AppText variant="bodyMedium" color="brandText">{t('lesson.goBack')}</AppText>
        </Pressable>
      </View>
    );
  }

  if (!detail && lessonQ.isError) {
    const locked = lessonQ.error.message.startsWith('403 ');
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 16 }}>
        <Illustration name={locked ? 'lesson-locked' : 'load-error'} style={{ width: 112 }} />
        <AppText variant="emphasis" style={{ textAlign: 'center' }}>{locked ? t('lesson.locked') : t('lesson.loadFailed')}</AppText>
        <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>
          {locked ? t('lesson.lockedDesc') : t('lesson.loadFailedDesc')}
        </AppText>
        <Pressable style={[styles.primary, { backgroundColor: c.brand, alignSelf: 'stretch' }]} onPress={() => router.back()}>
          <AppText variant="bodyMedium" style={{ color: '#fff', fontWeight: '600' }}>{t('lesson.goBack')}</AppText>
        </Pressable>
      </View>
    );
  }

  if (!detail) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  const programDay = complete.data?.programDay ?? null;
  const milestone = programDay && programDay % MILESTONE_DAYS === 0 ? programDay : null;

  if (done) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
        <View style={{ flex: 1, paddingHorizontal: 24, justifyContent: 'center', gap: 24 }}>
          <Illustration name={milestone ? 'milestone-14' : 'lesson-complete'} style={styles.doneArt} />
          <View style={{ gap: 6, alignItems: 'center' }}>
            <AppText style={styles.doneTitle}>{milestone ? t('celebrate.milestoneTitle', { n: milestone }) : t('lesson.done')}</AppText>
            {milestone ? (
              <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>{t('celebrate.milestoneBody', { n: milestone })}</AppText>
            ) : null}
            <AppText variant="emphasis" color="muted" style={{ fontWeight: '400', textAlign: 'center' }}>{detail.code} {detail.title}</AppText>
          </View>
        </View>
        <View style={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 28 }}>
          <Pressable style={[styles.primary, { backgroundColor: c.brand }]} onPress={() => resetTo('/(app)/(tabs)/learn')}>
            <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{t('lesson.backToLearn')}</AppText>
          </Pressable>
        </View>
      </View>
    );
  }

  const step = steps[stepIndex];
  const isLast = stepIndex === steps.length - 1;

  function finish() {
    complete.mutate(id);
    setDone(true);
  }

  function goNext() {
    if (isLast) {
      finish();
      return;
    }
    setStepIndex((i) => i + 1);
  }

  function goTask(task: LessonTask) {
    complete.mutate(id);
    startGuide(id, task);
    const watchEmpty = (watchlist.data ?? []).length === 0;
    const target = task.target === 'watchlist' && watchEmpty ? 'discover' : task.target;
    if (target === 'watchlist') {
      resetAndPush('/(app)/(tabs)/home', '/(app)/watchlist');
      return;
    }
    const route = TAB_ROUTE[target as keyof typeof TAB_ROUTE];
    if (route) resetTo(route);
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.top}>
        <Pressable onPress={() => router.back()} hitSlop={8} style={styles.close}>
          <AppText style={{ fontSize: 24, color: c.text, lineHeight: 26 }}>×</AppText>
        </Pressable>
        <View style={styles.progress}>
          {steps.map((_, i) => (
            <View key={i} style={[styles.progressSeg, { backgroundColor: i <= stepIndex ? c.brand : c.border }]} />
          ))}
        </View>
        <AppText variant="caption" color="muted" tabular style={{ minWidth: 36, textAlign: 'right' }}>{stepIndex + 1}/{steps.length}</AppText>
      </View>

      <ScrollView contentContainerStyle={{ padding: 24, gap: 20, flexGrow: 1 }}>
        {step.kind === 'card' ? (
          <>
            <View style={styles.metaRow}>
              <Illustration name={`level-${detail.code.split('.')[0]}`} style={styles.levelBadge} />
              <AppText variant="caption" color="muted" style={{ flex: 1 }}>{t('lesson.meta', { code: detail.code, title: detail.title, minutes: t('common.minutes', { n: detail.duration }) })}</AppText>
            </View>
            <View style={{ gap: 12 }}>
              <AppText style={styles.bigTitle}>{step.card.title}</AppText>
              <AppText variant="emphasis" style={{ fontWeight: '400', lineHeight: 25 }}>{step.card.body}</AppText>
            </View>
            {step.card.visual ? <LessonVisual visual={step.card.visual} /> : null}
          </>
        ) : step.kind === 'quiz' ? (
          <QuizStep
            step={step}
            selected={selected}
            answered={answered}
            onSelect={(i) => {
              if (i !== step.quiz.correct) errorHaptic();
              setPick({ step: stepIndex, option: i });
            }}
          />
        ) : (
          <>
            <AppText variant="caption" color="muted">{t('lesson.task')}</AppText>
            <AppText style={styles.quizTitle}>{step.task.description}</AppText>
            {detail.taskCompleted ? (
              <View style={[styles.taskBox, { backgroundColor: c.brandSubtle }]}>
                <View style={[styles.taskDoneDot, { backgroundColor: c.brand }]}>
                  <Svg width={12} height={12} viewBox="0 0 20 20" fill="none" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><Path d="M4.5 10.5l3.5 3.5 7.5-8" /></Svg>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="bodyMedium" color="brandText" style={{ fontWeight: '600' }}>{t('lesson.taskDone')}</AppText>
                  <AppText variant="caption">{t('lesson.taskDoneDesc')}</AppText>
                </View>
              </View>
            ) : (
              <>
                <View style={[styles.taskBox, { backgroundColor: c.surface }]}>
                  <View style={[styles.taskDot, { borderColor: c.muted }]} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="bodyMedium" style={{ fontWeight: '500' }}>{t('lesson.waiting')}</AppText>
                    <AppText variant="caption" color="muted">{t('lesson.taskHint')}</AppText>
                  </View>
                </View>
                <AppText variant="body" color="muted" style={{ lineHeight: 23 }}>{t('lesson.taskOptional')}</AppText>
              </>
            )}
          </>
        )}
      </ScrollView>

      <View style={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 24, gap: 8 }}>
        <AppText variant="caption" color="muted" style={{ textAlign: 'center' }}>{t('common.notAdvice')}</AppText>
        {step.kind === 'task' ? (
          detail.taskCompleted ? (
            <Pressable style={[styles.primary, { backgroundColor: c.brand }]} onPress={finish}>
              <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{t('lesson.finish')}</AppText>
            </Pressable>
          ) : (
            <>
              <Pressable style={[styles.primary, { backgroundColor: c.brand }]} onPress={() => goTask(step.task)}>
                <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{t('lesson.goToTask')}</AppText>
              </Pressable>
              <Pressable style={[styles.secondary, { borderColor: c.border }]} onPress={finish}>
                <AppText variant="emphasis">{t('lesson.finish')}</AppText>
              </Pressable>
            </>
          )
        ) : step.kind === 'quiz' ? (
          <Pressable
            style={[styles.primary, { backgroundColor: c.brand, opacity: answered && selected === step.quiz.correct ? 1 : 0.4 }]}
            disabled={!(answered && selected === step.quiz.correct)}
            onPress={goNext}
          >
            <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{isLast ? t('lesson.finish') : t('lesson.continue')}</AppText>
          </Pressable>
        ) : (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable style={[styles.secondary, { flex: 1, borderColor: c.border, opacity: stepIndex === 0 ? 0.4 : 1 }]} disabled={stepIndex === 0} onPress={() => setStepIndex((i) => Math.max(0, i - 1))}>
              <AppText variant="emphasis">{t('common.back')}</AppText>
            </Pressable>
            <Pressable style={[styles.primary, { flex: 2, backgroundColor: c.brand }]} onPress={goNext}>
              <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{isLast ? t('lesson.finish') : t('common.next')}</AppText>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

function QuizStep({ step, selected, answered, onSelect }: { step: { quiz: QuizQuestion; index: number; total: number }; selected: number | null; answered: boolean; onSelect: (i: number) => void }) {
  const theme = useTheme();
  const c = theme.colors;
  const { t } = useTranslation();
  const correct = answered && selected === step.quiz.correct;
  const wrong = answered && selected !== step.quiz.correct;

  return (
    <>
      <AppText variant="caption" color="muted">{t('lesson.question', { n: step.index + 1, total: step.total })}</AppText>
      <AppText style={styles.quizTitle}>{step.quiz.question}</AppText>
      <View style={{ gap: 8 }}>
        {step.quiz.options.map((opt, i) => {
          const isSel = selected === i;
          const isCorrect = correct && isSel;
          const isWrong = wrong && isSel;
          const border = isCorrect ? c.brand : isWrong ? c.down : c.border;
          return (
            <Pressable
              key={i}
              onPress={() => onSelect(i)}
              disabled={correct}
              style={[
                styles.option,
                { borderColor: border, backgroundColor: isCorrect ? c.brandSubtle : 'transparent', opacity: correct && !isSel ? 0.4 : 1 },
              ]}
            >
              <AppText variant="emphasis" style={{ flex: 1, fontWeight: '400' }}>{opt}</AppText>
              {isCorrect ? <AppText variant="bodyMedium" color="brandText" style={{ fontWeight: '700' }}>✓</AppText> : isWrong ? <AppText variant="bodyMedium" style={{ color: c.down, fontWeight: '700' }}>×</AppText> : null}
            </Pressable>
          );
        })}
      </View>
      {wrong ? (
        <View style={[styles.explain, { backgroundColor: c.surface }]}>
          <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{t('lesson.wrong')}</AppText>
          <AppText variant="body" color="muted" style={{ lineHeight: 22 }}>{t('lesson.wrongDesc')}</AppText>
        </View>
      ) : correct ? (
        <View style={[styles.explain, { backgroundColor: c.brandSubtle }]}>
          <AppText variant="bodyMedium" color="brandText" style={{ fontWeight: '600' }}>{t('lesson.correct')}</AppText>
          <AppText variant="body" style={{ lineHeight: 22 }}>{step.quiz.explanation}</AppText>
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 8, paddingRight: 16, height: 44 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  levelBadge: { width: 32 },
  progress: { flex: 1, flexDirection: 'row', gap: 4 },
  progressSeg: { flex: 1, height: 4, borderRadius: 2 },
  bigTitle: { fontSize: 28, fontWeight: '600', letterSpacing: -0.56, lineHeight: 33 },
  quizTitle: { fontSize: 24, fontWeight: '600', letterSpacing: -0.24, lineHeight: 29 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, borderWidth: 1.5 },
  explain: { padding: 16, borderRadius: 12, gap: 6 },
  taskBox: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 12 },
  taskDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed' },
  taskDoneDot: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  primary: { height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  secondary: { height: 52, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  doneArt: { width: 240, alignSelf: 'center' },
  doneTitle: { fontSize: 32, fontWeight: '600', letterSpacing: -0.64, lineHeight: 37 },
});
