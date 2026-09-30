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
} from './types';
import { Timeframe, TIMEFRAMES } from '@/format/timeframe';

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
  return useQuery({
    queryKey: ['quotes', key],
    queryFn: () => apiFetch<QuoteView[]>(`/market/quotes?symbols=${encodeURIComponent(key)}`),
    enabled: key.length > 0,
    refetchInterval: 15000,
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
  return useQuery({
    queryKey: ['quote', symbol],
    queryFn: () => apiFetch<QuoteView>(`/market/quotes/${symbol}`),
    enabled: !!symbol,
    refetchInterval: 15000,
  });
}

export function useCandles(symbol: string | undefined, timeframe: Timeframe) {
  return useQuery({
    queryKey: ['candles', symbol, timeframe],
    queryFn: () => apiFetch<CandleView[]>(`/market/candles/${symbol}?timeframe=${timeframe}`),
    enabled: !!symbol,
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
    },
  });
}

export function useCancelOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch<OrderView>(`/orders/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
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

export function useAddWatchlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (instrumentId: string) =>
      apiFetch<WatchlistItemView>('/watchlist', { method: 'POST', body: JSON.stringify({ instrumentId }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['watchlist'] }),
  });
}

export function useRemoveWatchlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (instrumentId: string) =>
      apiFetch<void>(`/watchlist/${instrumentId}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['watchlist'] }),
  });
}

export function useProfile() {
  return useQuery({
    queryKey: ['profile'],
    queryFn: () => apiFetch<ProfileView>('/me'),
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateProfileInput) =>
      apiFetch<ProfileView>('/me', { method: 'PATCH', body: JSON.stringify(input) }),
    onSuccess: (data) => qc.setQueryData(['profile'], data),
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
    mutationFn: (id: string) => apiFetch<{ completed: boolean }>(`/education/lessons/${id}/complete`, { method: 'POST' }),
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

export function useNotifications() {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: () => apiFetch<NotificationView[]>('/notifications'),
    refetchInterval: 30000,
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch<void>('/notifications/read-all', { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/notifications/${id}/read`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

export function useInsight(symbol: string | undefined) {
  return useQuery({
    queryKey: ['insight', symbol?.toUpperCase()],
    queryFn: async () => (await apiFetch<InsightView | undefined>(`/insight/${encodeURIComponent(symbol!)}`)) ?? null,
    enabled: !!symbol,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}
