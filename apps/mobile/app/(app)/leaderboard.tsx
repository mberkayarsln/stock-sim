import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View, ViewToken } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { Skeleton } from '@/components/skeleton';
import { SegmentControl } from '@/components/segment-control';
import { useAuth } from '@/auth/auth-provider';
import { useLeaderboard, useProfile } from '@/api/hooks';
import { LeaderboardPeriodParam, LeaderboardRow, LeaderboardView } from '@/api/types';
import { formatCount, formatDuration, formatProfit, formatReturn, formatWhen } from '@/format/leaderboard';
import { RANK_SLOT, RankingRow } from '@/leaderboard/ranking-row';
import { Illustration } from '@/illustrations/themed-svg';
import { Trophy } from '@/leaderboard/trophy';
import { RefreshCountdown } from '@/leaderboard/refresh-countdown';
import { WeekResultCard } from '@/leaderboard/week-result-card';
import { PrimaryButton } from '@/components/primary-button';
import { NicknameSheet } from '@/leaderboard/nickname-sheet';
import { direction } from '@/format/money';
import { trendColor } from '@/theme/trend';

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
  const [meInView, setMeInView] = useState<boolean | null>(null);

  const userId = session?.user.id;
  useFocusEffect(
    useCallback(() => {
      if (!userId || !profile.data || profile.data.nickname || profile.data.guest) return;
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

  const rows = data?.started ? data.rows : [];
  const viewability = useRef({ itemVisiblePercentThreshold: 50 }).current;
  const onViewable = useRef(({ viewableItems }: { viewableItems: ViewToken<LeaderboardRow>[] }) => {
    setMeInView(viewableItems.some((v) => v.item?.me));
  }).current;

  const me = data?.me ?? null;
  const showStrip = !!data && !!me && data.visible && meInView === false;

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
        data={board.isLoading ? [] : rows}
        keyExtractor={(r) => `${period}-${r.rank}-${r.name}`}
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
                  setMeInView(null);
                  setPeriod(v);
                }}
                options={[
                  { label: t('leaderboard.week'), value: 'week' },
                  { label: t('leaderboard.month'), value: 'month' },
                  { label: t('leaderboard.year'), value: 'year' },
                ]}
              />
            </View>
            {period === 'week' && userId ? <WeekResultCard userId={userId} /> : null}
            <Hero period={period} data={board.isLoading ? undefined : data} />
            <StatusCard data={board.isLoading ? undefined : data} updatedAt={board.dataUpdatedAt} />
            {board.isLoading ? <ListSkeleton /> : data && data.started && rows.length > 0 ? <AppText variant="section" style={styles.secTitle}>{listTitle(data, t)}</AppText> : null}
          </View>
        }
        renderItem={({ item, index }) => {
          const first = index === 0;
          const last = index === rows.length - 1;
          return (
            <View
              style={[
                styles.cell,
                { borderColor: c.border, backgroundColor: c.bg },
                first ? styles.cellFirst : null,
                last ? styles.cellLast : null,
              ]}
            >
              {first ? null : <View style={[styles.separator, { backgroundColor: c.border }]} />}
              <RankingRow rank={item.rank} name={item.name} avatar={item.avatar} returnPct={item.returnPct} me={item.me} />
            </View>
          );
        }}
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
            avatar={profile.data?.avatar}
            returnPct={me.returnPct}
            me
            style={{ borderRadius: 12 }}
          />
        </View>
      ) : null}

      <NicknameSheet open={sheetOpen} onClose={closeSheet} />
    </View>
  );
}

function listTitle(data: LeaderboardView, t: TFunction): string {
  if (!data.ended) return t('leaderboard.topPerformers');
  return data.period === 'WEEK' ? t('leaderboard.weekWinners') : data.period === 'MONTH' ? t('leaderboard.monthWinners') : t('leaderboard.yearWinners');
}

function Hero({ period, data }: { period: LeaderboardPeriodParam; data?: LeaderboardView }) {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const now = useMinuteTick();

  const title = data?.ended ? listTitle(data, t) : t(period === 'week' ? 'leaderboard.heroWeek' : period === 'month' ? 'leaderboard.heroMonth' : 'leaderboard.heroYear');
  const countdown = !data
    ? null
    : !data.started
      ? { label: t('leaderboard.statStartsIn'), at: data.startsAt }
      : data.ended
        ? { label: t('leaderboard.statNext'), at: data.nextStartsAt }
        : { label: t('leaderboard.statEndsIn'), at: data.endsAt };

  return (
    <View style={{ marginHorizontal: 16, marginTop: 16 }}>
      <View style={[styles.hero, { backgroundColor: c.hero }]}>
        <AppText style={styles.heroTitle}>{title}</AppText>
        <Trophy size={92} />
      </View>
      <View style={[styles.stats, { backgroundColor: c.raised, borderColor: c.border }]}>
        <Stat label={t('leaderboard.statPlayers')} icon={<PeopleIcon color={c.brandText} />} value={data ? formatCount(data.total) : null} />
        <View style={[styles.statDivider, { backgroundColor: c.border }]} />
        <Stat
          label={countdown?.label ?? t('leaderboard.statEndsIn')}
          icon={<ClockIcon color={c.brandText} />}
          value={countdown ? formatDuration(new Date(countdown.at).getTime() - now, t) : null}
        />
      </View>
    </View>
  );
}

function Stat({ label, icon, value }: { label: string; icon: React.ReactNode; value: string | null }) {
  const { colors: c } = useTheme();
  return (
    <View style={styles.stat}>
      <AppText variant="micro" color="muted" style={{ letterSpacing: 1.2 }}>{label}</AppText>
      <View style={styles.statValue}>
        {icon}
        {value === null ? (
          <Skeleton width={56} height={18} color={c.border} />
        ) : (
          <AppText tabular numberOfLines={1} style={{ fontSize: 20, fontWeight: '700', color: c.text }}>{value}</AppText>
        )}
      </View>
    </View>
  );
}

function StatusCard({ data, updatedAt }: { data?: LeaderboardView; updatedAt: number }) {
  const { colors: c } = useTheme();
  const { t } = useTranslation();

  let content: React.ReactNode;
  if (!data) {
    content = (
      <View style={{ gap: 10 }}>
        <Skeleton width={96} height={12} color={c.border} />
        <Skeleton width={180} height={28} radius={8} color={c.border} />
      </View>
    );
  } else if (data.guest) {
    content = (
      <View style={{ gap: 16 }}>
        <Message art="first-trade" title={t('guest.leaderboardTitle')} body={t('guest.leaderboardBody')} />
        <PrimaryButton label={t('guest.createAccount')} onPress={() => router.push('/(app)/create-account')} />
      </View>
    );
  } else if (!data.started || (data.total === 0 && !data.me && !data.eligible && !data.ended)) {
    content = <Message art="leaderboard-waiting" title={t('leaderboard.emptyTitle')} body={t('leaderboard.emptyBody')} />;
  } else if (!data.eligible) {
    content = (
      <View style={{ gap: 20 }}>
        <View style={{ gap: 14 }}>
          {['leaderboard.rule1', 'leaderboard.rule2', 'leaderboard.rule3'].map((key) => (
            <View key={key} style={styles.rule}>
              <View style={[styles.check, { backgroundColor: c.upSubtle }]}>
                <Svg width={14} height={14} viewBox="0 0 20 20" fill="none" stroke={c.up} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M5 10.5l3.2 3.2L15 7" />
                </Svg>
              </View>
              <AppText variant="body" style={{ flex: 1, fontSize: 16, fontWeight: '500', lineHeight: 22 }}>{t(key)}</AppText>
            </View>
          ))}
        </View>
        <PrimaryButton label={t('leaderboard.goDiscover')} onPress={() => router.push('/(app)/(tabs)/discover')} />
      </View>
    );
  } else if (!data.visible) {
    content = (
      <View style={{ gap: 16 }}>
        <Message art="leaderboard-hidden" title={t('leaderboard.homeHidden')} body={t('leaderboard.hiddenBody')} />
        <Pressable onPress={() => router.push('/(app)/settings')} style={[styles.outlineBtn, { borderColor: c.border }]}>
          <AppText variant="bodyMedium" style={{ color: c.brandText, fontWeight: '600' }}>{t('leaderboard.openSettings')}</AppText>
        </Pressable>
      </View>
    );
  } else if (data.ended && !data.me) {
    content = <Message title={endedTitle(data, t)} body={t('leaderboard.endedBody', { when: formatWhen(data.nextStartsAt, data.period !== 'WEEK') })} />;
  } else if (data.me) {
    content = (
      <View style={{ gap: 6 }}>
        <View style={styles.meHeader}>
          <AppText variant="caption" color="muted">{data.ended ? endedTitle(data, t) : t('leaderboard.yourRank')}</AppText>
          {data.ended ? null : <RefreshCountdown updatedAt={updatedAt} />}
        </View>
        <View style={styles.meLine}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <AppText tabular style={[styles.bigRank, { color: c.text }]}>{data.me.rank}.</AppText>
            <AppText variant="body" color="muted">{t('leaderboard.rankWord')}</AppText>
          </View>
          <AppText variant="emphasis" tabular style={{ color: trendColor(direction(data.me.returnPct), c) }}>{formatReturn(data.me.returnPct)}</AppText>
          <AppText variant="body" color="muted" tabular>{formatProfit(data.me.profit)}</AppText>
        </View>
      </View>
    );
  } else {
    content = <Message art="leaderboard-waiting" title={t('leaderboard.computingTitle')} body={t('leaderboard.computingBody')} />;
  }

  return <View style={[styles.card, { borderColor: c.border }]}>{content}</View>;
}

function endedTitle(data: LeaderboardView, t: TFunction): string {
  return data.period === 'WEEK' ? t('leaderboard.weekEnded') : data.period === 'MONTH' ? t('leaderboard.monthEnded') : t('leaderboard.yearEnded');
}

function Message({ title, body, art }: { title: string; body: string; art?: string }) {
  const text = (
    <View style={{ gap: 4, flex: art ? 1 : undefined, minWidth: 0 }}>
      <AppText variant="emphasis">{title}</AppText>
      <AppText variant="body" color="muted" style={{ lineHeight: 22 }}>{body}</AppText>
    </View>
  );
  if (!art) return text;
  return (
    <View style={styles.messageRow}>
      <Illustration name={art} style={styles.messageArt} />
      {text}
    </View>
  );
}

function PeopleIcon({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill={color}>
      <Circle cx={12} cy={8} r={3.2} />
      <Circle cx={5.5} cy={9.5} r={2.4} />
      <Circle cx={18.5} cy={9.5} r={2.4} />
      <Path d="M6.5 18.5c0-3.2 2.5-5.5 5.5-5.5s5.5 2.3 5.5 5.5v.5h-11v-.5z" />
      <Path d="M1.5 18.5c0-2.6 1.8-4.4 4-4.4.7 0 1.3.1 1.9.4-1 1.1-1.6 2.6-1.7 4.5H1.5v-.5zM22.5 18.5c0-2.6-1.8-4.4-4-4.4-.7 0-1.3.1-1.9.4 1 1.1 1.6 2.6 1.7 4.5h4.2v-.5z" />
    </Svg>
  );
}

function ClockIcon({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round">
      <Circle cx={10} cy={10} r={7.5} />
      <Path d="M10 6v4l2.5 2" />
    </Svg>
  );
}

function ListSkeleton() {
  const { colors: c } = useTheme();
  return (
    <View style={[styles.skelBox, { borderColor: c.border }]}>
      {[120, 88, 140, 96, 112, 80].map((w, i) => (
        <View key={i} style={[styles.skelRow, { borderTopColor: c.border, borderTopWidth: i ? 1 : 0 }]}>
          <Skeleton width={RANK_SLOT} height={RANK_SLOT} radius={999} />
          <Skeleton width={w} height={12} />
          <View style={{ marginLeft: 'auto' }}>
            <Skeleton width={72} height={28} radius={8} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  back: { width: 44, height: 44, alignItems: 'flex-start', justifyContent: 'center' },
  hero: { borderRadius: 20, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 56, flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroTitle: { flex: 1, color: '#FFFFFF', fontSize: 26, fontWeight: '800', lineHeight: 31, letterSpacing: -0.3 },
  stats: {
    marginHorizontal: 16,
    marginTop: -36,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  stat: { flex: 1, alignItems: 'center', gap: 8, paddingHorizontal: 8 },
  statValue: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statDivider: { width: 1, alignSelf: 'stretch' },
  card: { marginHorizontal: 16, marginTop: 20, padding: 20, borderRadius: 16, borderWidth: 1 },
  messageRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  messageArt: { width: 72 },
  outlineBtn: { height: 44, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  check: { width: 28, height: 28, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  meHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 24 },
  meLine: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 12 },
  bigRank: { fontSize: 32, fontWeight: '600', letterSpacing: -0.64, lineHeight: 36 },
  secTitle: { paddingHorizontal: 16, paddingTop: 28, paddingBottom: 12 },
  cell: { marginHorizontal: 16, borderLeftWidth: 1, borderRightWidth: 1, overflow: 'hidden' },
  cellFirst: { borderTopWidth: 1, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  cellLast: { borderBottomWidth: 1, borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  separator: { height: 1 },
  strip: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 8, paddingHorizontal: 16, borderTopWidth: 1 },
  skelBox: { marginHorizontal: 16, marginTop: 28, borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  skelRow: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 60, paddingHorizontal: 16 },
});
