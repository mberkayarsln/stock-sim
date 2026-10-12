import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View, ViewToken } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { Skeleton } from '@/components/skeleton';
import { SegmentControl } from '@/components/segment-control';
import { useAuth } from '@/auth/auth-provider';
import { useLeaderboard, useProfile } from '@/api/hooks';
import { LeaderboardPeriodParam, LeaderboardRow, LeaderboardView } from '@/api/types';
import { formatClock, formatCount, formatDuration, formatMonth, formatProfit, formatReturn, formatWhen } from '@/format/leaderboard';
import { MeChip, RankingRow } from '@/leaderboard/ranking-row';
import { NicknameSheet } from '@/leaderboard/nickname-sheet';

const PROMPT_KEY = (userId: string) => `leaderboard_nickname_prompt:${userId}`;

function useMinuteTick(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export default function LeaderboardScreen() {
  const { colors: c } = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { session } = useAuth();
  const profile = useProfile();
  const [period, setPeriod] = useState<LeaderboardPeriodParam>('week');
  const board = useLeaderboard(period);
  const data = board.data;
  const [sheetOpen, setSheetOpen] = useState(false);
  const [meInView, setMeInView] = useState(false);

  const userId = session?.user.id;
  useFocusEffect(
    useCallback(() => {
      if (!userId || !profile.data || profile.data.nickname) return;
      AsyncStorage.getItem(PROMPT_KEY(userId))
        .then((seen) => {
          if (!seen) setSheetOpen(true);
        })
        .catch(() => undefined);
    }, [userId, profile.data]),
  );

  function closeSheet() {
    setSheetOpen(false);
    if (userId) AsyncStorage.setItem(PROMPT_KEY(userId), '1').catch(() => undefined);
  }

  const listRows = (data?.rows ?? []).filter((r) => r.rank > 3);
  const viewability = useRef({ itemVisiblePercentThreshold: 50 }).current;
  const onViewable = useRef(({ viewableItems }: { viewableItems: ViewToken<LeaderboardRow>[] }) => {
    setMeInView(viewableItems.some((v) => v.item?.me));
  }).current;

  const me = data?.me ?? null;
  const showStrip = !!data && !!me && data.visible && me.rank > 3 && !meInView;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.nav}>
        <Pressable onPress={() => router.back()} hitSlop={8} style={styles.back}>
          <AppText style={{ fontSize: 28, color: c.brandText, lineHeight: 30 }}>‹</AppText>
        </Pressable>
        <AppText variant="emphasis" style={{ textAlign: 'center' }}>{t('leaderboard.title')}</AppText>
        <View style={{ width: 44 }} />
      </View>

      <FlatList
        data={board.isLoading ? [] : listRows}
        keyExtractor={(r) => `${r.rank}-${r.name}`}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={viewability}
        contentContainerStyle={{ paddingBottom: showStrip ? 120 : 32 }}
        ListHeaderComponent={
          <View>
            <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
              <SegmentControl
                height={36}
                value={period}
                onChange={(v) => {
                  setMeInView(false);
                  setPeriod(v);
                }}
                options={[
                  { label: t('leaderboard.week'), value: 'week' },
                  { label: t('leaderboard.month'), value: 'month' },
                  { label: t('leaderboard.year'), value: 'year' },
                ]}
              />
            </View>
            {board.isLoading || !data ? <LoadingCard /> : <PeriodCard data={data} />}
            {data && data.started && data.rows.length > 0 ? <TopThree data={data} /> : null}
            {data && data.started && listRows.length > 0 ? (
              <View style={[styles.listHead, { borderBottomColor: c.border }]}>
                <AppText variant="emphasis">{t('leaderboard.list')}</AppText>
                <AppText variant="caption" color="muted" tabular>{t('leaderboard.people', { n: formatCount(data.total) })}</AppText>
              </View>
            ) : null}
            {board.isLoading ? <ListSkeleton /> : null}
          </View>
        }
        renderItem={({ item }) => (
          <RankingRow rank={item.rank} name={item.name} returnPct={item.returnPct} profit={item.profit} me={item.me} style={{ borderBottomWidth: 1, borderBottomColor: c.border }} />
        )}
        ListFooterComponent={
          data && data.rows.length > 0 ? (
            <AppText variant="caption" color="muted" style={{ paddingHorizontal: 16, paddingTop: 16, lineHeight: 18 }}>{t('leaderboard.disclaimer')}</AppText>
          ) : null
        }
      />

      {showStrip && me ? (
        <View style={[styles.strip, { backgroundColor: c.bg, borderTopColor: c.border, paddingBottom: Math.max(insets.bottom, 12) }]}>
          <RankingRow
            rank={me.rank}
            name={profile.data?.nickname ?? data!.rows.find((r) => r.me)?.name ?? t('leaderboard.you')}
            returnPct={me.returnPct}
            profit={me.profit}
            me
            style={{ borderRadius: 12, paddingHorizontal: 8 }}
          />
        </View>
      ) : null}

      <NicknameSheet open={sheetOpen} onClose={closeSheet} />
    </View>
  );
}

function PeriodCard({ data }: { data: LeaderboardView }) {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const now = useMinuteTick();

  const label = data.period === 'WEEK' ? t('leaderboard.thisWeek') : data.period === 'MONTH' ? formatMonth(data.key) : data.key;
  const empty = !data.started || (data.total === 0 && !data.me && !data.eligible);
  const endedTitle = data.period === 'WEEK' ? t('leaderboard.weekEnded') : data.period === 'MONTH' ? t('leaderboard.monthEnded') : t('leaderboard.yearEnded');
  const nextKey = data.period === 'WEEK' ? 'leaderboard.nextWeek' : data.period === 'MONTH' ? 'leaderboard.nextMonth' : 'leaderboard.nextYear';
  const nextWhen = formatWhen(data.nextStartsAt, data.period !== 'WEEK');

  const pill = data.ended
    ? t(nextKey, { when: nextWhen, time: formatDuration(new Date(data.nextStartsAt).getTime() - now, t) })
    : t('leaderboard.endsIn', { time: formatDuration(new Date(data.endsAt).getTime() - now, t) });

  return (
    <View style={[styles.card, { backgroundColor: c.surface }]}>
      <AppText variant="caption" color="muted">{label}</AppText>

      {empty && !data.ended ? (
        <Message title={t('leaderboard.emptyTitle')} body={t('leaderboard.emptyBody')} />
      ) : data.ended ? (
        <Message title={endedTitle} body={t('leaderboard.endedBody', { when: nextWhen })} />
      ) : !data.eligible ? (
        <>
          <Message title={t('leaderboard.joinTitle')} body={t('leaderboard.joinBody')} />
          <Pressable onPress={() => router.push('/(app)/(tabs)/discover')} style={[styles.outline, { borderColor: c.border, backgroundColor: c.bg }]}>
            <AppText variant="body" style={{ color: c.brandText, fontWeight: '600' }}>{t('leaderboard.goDiscover')}</AppText>
          </Pressable>
        </>
      ) : data.me ? (
        <View style={{ gap: 6 }}>
          <View style={styles.meLine}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
              <AppText tabular style={[styles.bigRank, { color: c.text }]}>{data.me.rank}.</AppText>
              <AppText variant="body" color="muted">{t('leaderboard.rankWord')}</AppText>
            </View>
            <AppText variant="emphasis" tabular style={{ color: Number(data.me.returnPct) >= 0 ? c.up : c.down }}>{formatReturn(data.me.returnPct)}</AppText>
            <AppText variant="body" color="muted" tabular>{formatProfit(data.me.profit)}</AppText>
          </View>
          {!data.visible ? <AppText variant="caption" color="muted">{t('leaderboard.hiddenNote')}</AppText> : null}
        </View>
      ) : (
        <Message title={t('leaderboard.computingTitle')} body={t('leaderboard.computingBody')} />
      )}

      {empty && !data.ended ? null : (
        <View style={styles.metaRow}>
          <View style={[styles.pill, { backgroundColor: c.bg }]}>
            <Svg width={14} height={14} viewBox="0 0 20 20" fill="none" stroke={c.muted} strokeWidth={2} strokeLinecap="round">
              <Circle cx={10} cy={10} r={7} />
              <Path d="M10 6v4l2.5 2" />
            </Svg>
            <AppText variant="caption" tabular style={{ fontWeight: '500' }}>{pill}</AppText>
          </View>
          {data.updatedAt && !data.ended ? (
            <AppText variant="caption" color="muted" tabular>{t('leaderboard.updated', { time: formatClock(data.updatedAt) })}</AppText>
          ) : null}
        </View>
      )}
    </View>
  );
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <View style={{ gap: 4 }}>
      <AppText variant="emphasis">{title}</AppText>
      <AppText variant="body" color="muted" style={{ lineHeight: 22 }}>{body}</AppText>
    </View>
  );
}

function TopThree({ data }: { data: LeaderboardView }) {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const top = data.rows.filter((r) => r.rank <= 3);
  const medals = [
    [c.medal1, c.medal1Text],
    [c.medal2, c.medal2Text],
    [c.medal3, c.medal3Text],
  ];
  const title = data.ended
    ? data.period === 'WEEK'
      ? t('leaderboard.weekWinners')
      : data.period === 'MONTH'
        ? t('leaderboard.monthWinners')
        : t('leaderboard.yearWinners')
    : t('leaderboard.topThree');

  return (
    <View>
      <AppText variant="emphasis" style={styles.secTitle}>{title}</AppText>
      <View style={[styles.topBox, { backgroundColor: c.surface }]}>
        {top.map((r, i) => {
          const first = r.rank === 1;
          const [bg, fg] = medals[r.rank - 1];
          return (
            <View key={r.rank} style={[styles.topRow, { minHeight: first ? 72 : 60, borderTopWidth: i ? 1 : 0, borderTopColor: c.border }]}>
              <View style={[styles.medal, { width: first ? 40 : 36, height: first ? 40 : 36, backgroundColor: bg }]}>
                <AppText variant="body" tabular style={{ fontWeight: '600', color: fg }}>{r.rank}</AppText>
              </View>
              <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <AppText variant={first ? 'emphasis' : 'body'} numberOfLines={1} style={{ flexShrink: 1, fontWeight: '600' }}>{r.name}</AppText>
                {r.me ? <MeChip /> : null}
              </View>
              <View style={{ alignItems: 'flex-end', gap: 2 }}>
                <AppText variant={first ? 'emphasis' : 'body'} tabular style={{ fontWeight: '600', color: Number(r.returnPct) >= 0 ? c.up : c.down }}>{formatReturn(r.returnPct)}</AppText>
                <AppText variant="caption" color="muted" tabular>{formatProfit(r.profit)}</AppText>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function LoadingCard() {
  const { colors: c } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: c.surface }]}>
      <Skeleton width={72} height={12} color={c.border} />
      <Skeleton width={160} height={28} radius={8} color={c.border} />
      <Skeleton width={200} height={12} color={c.border} />
    </View>
  );
}

function ListSkeleton() {
  const { colors: c } = useTheme();
  return (
    <View style={{ marginTop: 24, borderTopWidth: 1, borderTopColor: c.border }}>
      {[120, 88, 140, 96, 112, 80, 132, 104].map((w, i) => (
        <View key={i} style={[styles.skelRow, { borderBottomColor: c.border }]}>
          <Skeleton width={24} height={12} />
          <Skeleton width={w} height={12} />
          <View style={{ marginLeft: 'auto', alignItems: 'flex-end', gap: 6 }}>
            <Skeleton width={52} height={12} />
            <Skeleton width={40} height={10} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  back: { width: 44, height: 44, alignItems: 'flex-start', justifyContent: 'center' },
  card: { marginHorizontal: 16, marginTop: 16, padding: 16, borderRadius: 16, gap: 12 },
  meLine: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 12 },
  bigRank: { fontSize: 32, fontWeight: '600', letterSpacing: -0.64, lineHeight: 36 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 28, paddingHorizontal: 10, borderRadius: 8 },
  outline: { height: 44, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  secTitle: { paddingHorizontal: 16, paddingTop: 24, paddingBottom: 8 },
  topBox: { marginHorizontal: 16, borderRadius: 16, overflow: 'hidden' },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12 },
  medal: { borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  listHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 24, paddingBottom: 8, borderBottomWidth: 1 },
  strip: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 8, paddingHorizontal: 8, borderTopWidth: 1 },
  skelRow: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 56, paddingHorizontal: 16, borderBottomWidth: 1 },
});
