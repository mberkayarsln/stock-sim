import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from './client';
import {
  CandleView,
  EducationOverview,
  InsightView,
  InstrumentView,
  LessonDetail,
  NotificationView,
  OrderView,
  PlaceOrderInput,
  PortfolioSummary,
  PositionView,
  ProfileView,
  QuoteView,
  UpdateProfileInput,
  WatchlistItemView,
  AlertDirection,
  PriceAlertView,
  TipView,
  LeaderboardPeriodParam,
  EntitlementsView, EquityBaselines, LeaderboardSummary,
  LeaderboardView,
  MarketStatus,
  OptionChainView,
  OptionDetailView,
  OptionKind,
} from './types';
import { Timeframe, TIMEFRAMES } from '@/format/timeframe';
import { useScreenFocused } from '@/hooks/use-screen-focused';

export function useInstrumentSearch(query: string) {
  const q = query.trim();
  return useQuery({
    queryKey: ['instruments', 'search', q],
    queryFn: () => apiFetch<InstrumentView[]>(`/instruments/search?q=${encodeURIComponent(q)}`),
    enabled: q.length > 0,
  });
}

export function useInstrumentsBySymbols(symbols: string[]) {
  const key = [...symbols].map((s) => s.toUpperCase()).sort().join(',');
  return useQuery({
    queryKey: ['instruments', 'lookup', key],
    queryFn: () => apiFetch<InstrumentView[]>(`/instruments/lookup?symbols=${encodeURIComponent(key)}`),
    enabled: key.length > 0,
  });
}

export function useQuotes(symbols: string[]) {
  const key = [...symbols].map((s) => s.toUpperCase()).sort().join(',');
  const focused = useScreenFocused();
  return useQuery({
    queryKey: ['quotes', key],
    queryFn: () => apiFetch<QuoteView[]>(`/market/quotes?symbols=${encodeURIComponent(key)}`),
    enabled: key.length > 0,
    refetchInterval: 15000,
    subscribed: focused,
  });
}

export function useInstrument(id: string) {
  return useQuery({
    queryKey: ['instruments', id],
    queryFn: () => apiFetch<InstrumentView>(`/instruments/${id}`),
    enabled: !!id,
  });
}

export function useQuote(symbol: string | undefined) {
  const focused = useScreenFocused();
  return useQuery({
    queryKey: ['quote', symbol],
    queryFn: () => apiFetch<QuoteView>(`/market/quotes/${symbol}`),
    enabled: !!symbol,
    refetchInterval: 15000,
    subscribed: focused,
  });
}

export function useCandles(symbol: string | undefined, timeframe: Timeframe) {
  return useQuery({
    queryKey: ['candles', symbol, timeframe],
    queryFn: () => apiFetch<CandleView[]>(`/market/candles/${symbol}?timeframe=${timeframe}`),
    enabled: !!symbol,
    refetchInterval: timeframe === '1G' ? 5 * 60_000 : false,
  });
}

export function usePrefetchCandles(symbol: string | undefined, ready: boolean) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!symbol || !ready) {
      return;
    }
    for (const tf of TIMEFRAMES) {
      qc.prefetchQuery({
        queryKey: ['candles', symbol, tf],
        queryFn: () => apiFetch<CandleView[]>(`/market/candles/${symbol}?timeframe=${tf}`),
      });
    }
  }, [symbol, ready, qc]);
}

export function usePortfolio() {
  return useQuery({
    queryKey: ['portfolio'],
    queryFn: () => apiFetch<PortfolioSummary>('/portfolio'),
  });
}

export function usePositions() {
  return useQuery({
    queryKey: ['positions'],
    queryFn: () => apiFetch<PositionView[]>('/portfolio/positions'),
    refetchInterval: (query) => ((query.state.data ?? []).some((p) => p.option) ? 30_000 : false),
  });
}

export function useOrders() {
  return useQuery({
    queryKey: ['orders'],
    queryFn: () => apiFetch<OrderView[]>('/orders'),
  });
}

export function usePlaceOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: PlaceOrderInput) =>
      apiFetch<OrderView>('/orders', { method: 'POST', body: JSON.stringify(input) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['portfolio'] });
      qc.invalidateQueries({ queryKey: ['positions'] });
      qc.invalidateQueries({ queryKey: ['insight'] });
      qc.invalidateQueries({ queryKey: ['entitlements'] });
    },
  });
}

export function useCancelOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch<OrderView>(`/orders/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['entitlements'] });
      qc.invalidateQueries({ queryKey: ['portfolio'] });
    },
  });
}

export function useWatchlist() {
  return useQuery({
    queryKey: ['watchlist'],
    queryFn: () => apiFetch<WatchlistItemView[]>('/watchlist'),
  });
}

const WATCHLIST_KEY = ['watchlist'];
const WATCHLIST_MUTATION = ['watchlist-mutation'];

interface WatchlistContext {
  previous: WatchlistItemView[] | undefined;
}

function useWatchlistMutation<TVar>(
  request: (v: TVar) => Promise<unknown>,
  apply: (list: WatchlistItemView[], v: TVar) => WatchlistItemView[],
) {
  const qc = useQueryClient();
  return useMutation<unknown, Error, TVar, WatchlistContext>({
    mutationKey: WATCHLIST_MUTATION,
    mutationFn: request,
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: WATCHLIST_KEY });
      const previous = qc.getQueryData<WatchlistItemView[]>(WATCHLIST_KEY);
      qc.setQueryData<WatchlistItemView[]>(WATCHLIST_KEY, (list) => apply(list ?? [], v));
      return { previous };
    },
    onError: (_error, _v, context) => {
      if (context) qc.setQueryData(WATCHLIST_KEY, context.previous);
    },
    onSettled: () => {
      if (qc.isMutating({ mutationKey: WATCHLIST_MUTATION }) <= 1) {
        qc.invalidateQueries({ queryKey: WATCHLIST_KEY });
      }
    },
  });
}

export function useAddWatchlist() {
  return useWatchlistMutation<InstrumentView>(
    (instrument) =>
      apiFetch<WatchlistItemView>('/watchlist', { method: 'POST', body: JSON.stringify({ instrumentId: instrument.id }) }),
    (list, instrument) => (list.some((i) => i.id === instrument.id) ? list : [...list, instrument]),
  );
}

export function useRemoveWatchlist() {
  return useWatchlistMutation<string>(
    (instrumentId) => apiFetch<void>(`/watchlist/${instrumentId}`, { method: 'DELETE' }),
    (list, instrumentId) => list.filter((i) => i.id !== instrumentId),
  );
}

export function useProfile() {
  return useQuery({
    queryKey: ['profile'],
    queryFn: () => apiFetch<ProfileView>('/me'),
  });
}

export function useLeaderboard(period: LeaderboardPeriodParam) {
  return useQuery({
    queryKey: ['leaderboard', period],
    queryFn: () => apiFetch<LeaderboardView>(`/leaderboard?period=${period}`),
    refetchInterval: 5 * 60_000,
  });
}

export function useOptionExpirations(underlying: string | undefined) {
  return useQuery({
    queryKey: ['options', 'expirations', underlying?.toUpperCase()],
    queryFn: () => apiFetch<string[]>(`/options/${encodeURIComponent(underlying!)}/expirations`),
    enabled: !!underlying,
    staleTime: 10 * 60_000,
  });
}

export function useOptionChain(underlying: string | undefined, expiration: string | undefined, type: OptionKind) {
  return useQuery({
    queryKey: ['options', 'chain', underlying?.toUpperCase(), expiration, type],
    queryFn: () => apiFetch<OptionChainView>(`/options/${encodeURIComponent(underlying!)}/chain?expiration=${expiration}&type=${type.toLowerCase()}`),
    enabled: !!underlying && !!expiration,
    staleTime: 10_000,
    refetchInterval: 20_000,
  });
}

export function useOptionDetail(symbol: string | undefined) {
  return useQuery({
    queryKey: ['options', 'detail', symbol?.toUpperCase()],
    queryFn: () => apiFetch<OptionDetailView>(`/options/contracts/${encodeURIComponent(symbol!)}`),
    enabled: !!symbol,
    staleTime: 5_000,
    refetchInterval: 10_000,
  });
}

export function useResolveOption() {
  return useMutation({
    mutationFn: (symbol: string) => apiFetch<InstrumentView>(`/options/contracts/${encodeURIComponent(symbol)}`, { method: 'POST' }),
  });
}

export function useMarketStatus() {
  return useQuery({
    queryKey: ['market', 'status'],
    queryFn: () => apiFetch<MarketStatus>('/market/status'),
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
}

export function useResetPortfolio() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch<void>('/orders/reset', { method: 'POST' }),
    onSuccess: () => {
      for (const key of ['orders', 'portfolio', 'positions', 'leaderboard', 'equity', 'entitlements', 'insight']) {
        qc.invalidateQueries({ queryKey: [key] });
      }
    },
  });
}

export function useEntitlements() {
  return useQuery({
    queryKey: ['entitlements'],
    queryFn: () => apiFetch<EntitlementsView>('/entitlements'),
    staleTime: 30_000,
  });
}

export function useEquityBaselines() {
  return useQuery({
    queryKey: ['equity', 'baselines'],
    queryFn: () => apiFetch<EquityBaselines>('/leaderboard/baselines'),
    staleTime: 5 * 60_000,
    refetchInterval: 10 * 60_000,
  });
}

export function useLeaderboardSummary() {
  return useQuery({
    queryKey: ['leaderboard', 'summary'],
    queryFn: () => apiFetch<LeaderboardSummary>('/leaderboard/summary'),
  });
}

export function useDeleteAccount() {
  return useMutation({
    mutationFn: (input: { appleAuthorizationCode?: string }) =>
      apiFetch<void>('/me', { method: 'DELETE', body: JSON.stringify(input) }),
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation<ProfileView, Error, UpdateProfileInput, { previous: ProfileView | undefined }>({
    mutationFn: (input) => apiFetch<ProfileView>('/me', { method: 'PATCH', body: JSON.stringify(input) }),
    onMutate: async (input) => {
      await qc.cancelQueries({ queryKey: ['profile'] });
      const previous = qc.getQueryData<ProfileView>(['profile']);
      if (previous) qc.setQueryData<ProfileView>(['profile'], { ...previous, ...input });
      if (input.avatar !== undefined) {
        qc.setQueriesData<LeaderboardView>({ queryKey: ['leaderboard'] }, (view) =>
          view?.rows ? { ...view, rows: view.rows.map((r) => (r.me ? { ...r, avatar: input.avatar ?? null } : r)) } : view,
        );
      }
      return { previous };
    },
    onError: (_error, input, context) => {
      if (context?.previous) qc.setQueryData(['profile'], context.previous);
      if (input.avatar !== undefined) qc.invalidateQueries({ queryKey: ['leaderboard'] });
    },
    onSuccess: (data, input) => {
      qc.setQueryData(['profile'], data);
      if (input.nickname !== undefined || input.leaderboardVisible !== undefined || input.avatar !== undefined) {
        qc.invalidateQueries({ queryKey: ['leaderboard'] });
        setTimeout(() => qc.invalidateQueries({ queryKey: ['leaderboard'] }), 2000);
      }
    },
  });
}

export function useEducationOverview() {
  return useQuery({
    queryKey: ['education', 'overview'],
    queryFn: () => apiFetch<EducationOverview>('/education/overview'),
  });
}

export function useLesson(id: string) {
  return useQuery({
    queryKey: ['education', 'lesson', id],
    queryFn: () => apiFetch<LessonDetail>(`/education/lessons/${id}`),
    enabled: !!id,
    retry: (count, error) => !/^40[34] /.test(error.message) && count < 2,
  });
}

export function useCompleteLesson() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch<{ completed: boolean; programDay: number | null }>(`/education/lessons/${id}/complete`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['education'] }),
  });
}

export function useCompleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ taskCompleted: boolean }>(`/education/lessons/${id}/task-complete`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['education'] }),
  });
}

const NOTIFICATIONS_KEY = ['notifications'];
const NOTIFICATIONS_MUTATION = ['notifications-mutation'];

export function useNotifications() {
  return useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: () => apiFetch<NotificationView[]>('/notifications'),
  });
}

interface NotificationsContext {
  previous: NotificationView[] | undefined;
}

function useNotificationsMutation<TVar>(
  request: (v: TVar) => Promise<unknown>,
  apply: (list: NotificationView[], v: TVar) => NotificationView[],
) {
  const qc = useQueryClient();
  return useMutation<unknown, Error, TVar, NotificationsContext>({
    mutationKey: NOTIFICATIONS_MUTATION,
    mutationFn: request,
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: NOTIFICATIONS_KEY });
      const previous = qc.getQueryData<NotificationView[]>(NOTIFICATIONS_KEY);
      qc.setQueryData<NotificationView[]>(NOTIFICATIONS_KEY, (list) => apply(list ?? [], v));
      return { previous };
    },
    onError: (_error, _v, context) => {
      if (context) qc.setQueryData(NOTIFICATIONS_KEY, context.previous);
    },
    onSettled: () => {
      if (qc.isMutating({ mutationKey: NOTIFICATIONS_MUTATION }) <= 1) {
        qc.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
      }
    },
  });
}

export function useMarkAllNotificationsRead() {
  return useNotificationsMutation<void>(
    () => apiFetch<void>('/notifications/read-all', { method: 'POST' }),
    (list) => list.map((n) => (n.read ? n : { ...n, read: true })),
  );
}

export function useMarkNotificationRead() {
  return useNotificationsMutation<string>(
    (id) => apiFetch<void>(`/notifications/${id}/read`, { method: 'POST' }),
    (list, id) => list.map((n) => (n.id === id && !n.read ? { ...n, read: true } : n)),
  );
}

export function useInsight(symbol: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['insight', symbol?.toUpperCase()],
    queryFn: async () => (await apiFetch<InsightView | undefined>(`/insight/${encodeURIComponent(symbol!)}`)) ?? null,
    enabled: !!symbol && enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

export function usePriceAlerts(instrumentId: string | undefined) {
  return useQuery({
    queryKey: ['alerts', instrumentId],
    queryFn: () => apiFetch<PriceAlertView[]>(`/alerts?instrumentId=${instrumentId}`),
    enabled: !!instrumentId,
  });
}

export function useCreatePriceAlert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { instrumentId: string; direction: AlertDirection; targetPrice: string }) =>
      apiFetch<PriceAlertView>('/alerts', { method: 'POST', body: JSON.stringify(input) }),
    onSuccess: (alert) => {
      qc.setQueryData<PriceAlertView[]>(['alerts', alert.instrumentId], (list) => [alert, ...(list ?? [])]);
      qc.invalidateQueries({ queryKey: ['entitlements'] });
    },
  });
}

export function useDeletePriceAlert(instrumentId: string | undefined) {
  const qc = useQueryClient();
  const key = ['alerts', instrumentId];
  return useMutation<void, Error, string, { previous: PriceAlertView[] | undefined }>({
    mutationFn: (id) => apiFetch<void>(`/alerts/${id}`, { method: 'DELETE' }),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<PriceAlertView[]>(key);
      qc.setQueryData<PriceAlertView[]>(key, (list) => (list ?? []).filter((a) => a.id !== id));
      return { previous };
    },
    onError: (_error, _id, context) => {
      if (context) qc.setQueryData(key, context.previous);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['entitlements'] }),
  });
}

export type TipScreen = 'home' | 'discover' | 'instrument' | 'order' | 'orders' | 'learn';

export function useTip(screen: TipScreen, enabled: boolean) {
  return useQuery({
    queryKey: ['tips', screen],
    queryFn: () => apiFetch<{ tip: TipView | null }>(`/education/tips?screen=${screen}`),
    enabled,
    staleTime: 0,
  });
}

export function useDismissTip(screen: TipScreen) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/education/tips/${id}/dismiss`, { method: 'POST' }),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ['tips', screen] });
      qc.setQueryData(['tips', screen], { tip: null });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['tips', screen] }),
  });
}
