import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { ProgramDayState, ProgramView } from '@/api/types';

const WEEK = 7;

function useMinuteTick(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export function StreakCard({ program, onUnlock }: { program: ProgramView; onUnlock: () => void }) {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const now = useMinuteTick();
  const next = program.next;

  const remainingMs = next?.unlocksAt ? new Date(next.unlocksAt).getTime() - now : 0;
  const waiting = !!next && !next.available && remainingMs > 0;

  const firedFor = useRef<string | null>(null);
  useEffect(() => {
    const key = next?.unlocksAt ?? null;
    if (key && next && !next.available && remainingMs <= 0 && firedFor.current !== key) {
      firedFor.current = key;
      onUnlock();
    }
  }, [next, remainingMs, onUnlock]);

  const totalMin = Math.max(Math.ceil(remainingMs / 60_000), 0);
  const meta = !next
    ? null
    : waiting
      ? t('learn.programTomorrow', { n: next.day, time: t('learn.unlocksIn', { h: Math.floor(totalMin / 60), m: totalMin % 60 }) })
      : t('learn.programToday', { n: next.day });

  const weeks = [0, 1].map((w) => {
    const days = program.days.slice(w * WEEK, (w + 1) * WEEK);
    return { n: w + 1, days, done: days.filter((d) => d.state === 'done').length };
  });

  return (
    <View style={[styles.card, { backgroundColor: c.surface }]}>
      <View style={styles.pillRow}>
        <View style={[styles.pill, { backgroundColor: program.streak > 0 ? c.brandSubtle : c.bg }]}>
          <Svg width={12} height={12} viewBox="0 0 12 12" fill="none" stroke={program.streak > 0 ? c.brandText : c.muted} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M1.5 9.5 L4.5 6 L7 8 L10.5 3" />
            <Path d="M7.5 3 L10.5 3 L10.5 6" />
          </Svg>
          <AppText variant="caption" tabular style={{ fontWeight: '600', color: program.streak > 0 ? c.brandText : c.muted }}>
            {program.streak > 0 ? t('learn.streak', { count: program.streak }) : t('learn.noStreak')}
          </AppText>
        </View>
      </View>

      <AppText variant="caption" color="muted" tabular>{meta ?? t('learn.programDone')}</AppText>

      {weeks.map((w) => (
        <View key={w.n} style={{ gap: 10 }}>
          <View style={styles.weekHead}>
            <AppText variant="body" style={{ fontWeight: '600' }}>{t('learn.week', { n: w.n })}</AppText>
            <AppText variant="caption" tabular style={{ color: w.done === WEEK ? c.brandText : c.muted }}>{w.done}/{WEEK}</AppText>
          </View>
          <View style={styles.days}>
            {w.days.map((d) => (
              <View key={d.day} style={styles.cell}>
                <DayCircle day={d.day} state={d.state} />
              </View>
            ))}
          </View>
        </View>
      ))}

      {program.missed && next ? (
        <View style={[styles.note, { backgroundColor: c.bg }]}>
          <AppText variant="caption" style={{ fontWeight: '600' }}>{t('learn.missedTitle')}</AppText>
          <AppText variant="caption" color="muted" style={{ lineHeight: 18 }}>{t('learn.missedBody', { done: program.done, next: next.day })}</AppText>
        </View>
      ) : null}

      {program.milestone ? (
        <View style={[styles.note, styles.milestone, { backgroundColor: c.brandSubtle }]}>
          <View style={[styles.badge, { backgroundColor: c.brand }]}>
            <Svg width={18} height={18} viewBox="0 0 20 20" fill="none" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Rect x={3} y={4.5} width={14} height={12} rx={2} />
              <Path d="M3 8.5h14M7 2.5v4M13 2.5v4" />
            </Svg>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="caption" style={{ fontWeight: '600', color: c.brandText }}>{t('learn.milestoneTitle')}</AppText>
            <AppText variant="caption" color="muted">{t('learn.milestoneBody')}</AppText>
          </View>
        </View>
      ) : null}
    </View>
  );
}

function DayCircle({ day, state }: { day: number; state: ProgramDayState }) {
  const { colors: c } = useTheme();
  const box =
    state === 'done'
      ? { backgroundColor: c.brand, borderWidth: 0 }
      : state === 'today'
        ? { backgroundColor: c.brandSubtle, borderWidth: 2, borderColor: c.brand }
        : state === 'tomorrow'
          ? { backgroundColor: c.bg, borderWidth: 1.5, borderColor: c.brand, borderStyle: 'dashed' as const }
          : { backgroundColor: c.bg, borderWidth: 0 };
  const color = state === 'today' ? c.brandText : state === 'tomorrow' ? c.text : c.muted;

  return (
    <View style={[styles.circle, box]}>
      {state === 'done' ? (
        <Svg width={16} height={16} viewBox="0 0 20 20" fill="none" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M4.5 10.5l3.5 3.5 7.5-8" />
        </Svg>
      ) : (
        <AppText variant="body" tabular style={{ fontWeight: '600', color }}>{day}</AppText>
      )}
      {state === 'locked' ? (
        <View style={[styles.lock, { backgroundColor: c.surface }]}>
          <Svg width={10} height={10} viewBox="0 0 20 20" fill="none" stroke={c.muted} strokeWidth={2.4}>
            <Rect x={4} y={9} width={12} height={8} rx={2} />
            <Path d="M7 9V6.5a3 3 0 0 1 6 0V9" />
          </Svg>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, marginTop: 12, padding: 16, borderRadius: 16, gap: 16 },
  pillRow: { flexDirection: 'row' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 24, paddingHorizontal: 10, borderRadius: 8 },
  weekHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  days: { flexDirection: 'row', gap: 4 },
  cell: { flex: 1, alignItems: 'center' },
  circle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  lock: { position: 'absolute', right: -3, bottom: -3, width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  note: { padding: 12, borderRadius: 12, gap: 2 },
  milestone: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badge: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
