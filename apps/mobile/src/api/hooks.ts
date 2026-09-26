import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { apiFetch } from './client';
import {
  AppConfig,
  CandleView,
  InstrumentDetailView,
  InstrumentView,
  OrderView,
  PlaceOrderInput,
  PortfolioSummary,
  PositionView,
  WatchlistItemView,
} from './types';
import { resolveTimeframe, Timeframe } from '@/format/timeframe';

export function useConfig() {
  return useQuery({
    queryKey: ['config'],
    queryFn: () => apiFetch<AppConfig>('/config'),
    staleTime: Infinity,
    gcTime: Infinity,
  });
}

export function useWatchlist() {
  return useQuery({
    queryKey: ['watchlist'],
    queryFn: () => apiFetch<WatchlistItemView[]>('/watchlist'),
  });
}

export function useInstrument(id: string) {
  return useQuery({
    queryKey: ['instrument', id],
    queryFn: () => apiFetch<InstrumentDetailView>(`/instruments/${id}`),
    enabled: id.length > 0,
  });
}

export function useCandles(id: string, timeframe: Timeframe) {
  return useQuery({
    queryKey: ['candles', id, timeframe],
    queryFn: () => {
      const { alpaca, from, to } = resolveTimeframe(timeframe);
      const params = new URLSearchParams({ timeframe: alpaca, from, to });
      return apiFetch<CandleView[]>(
        `/instruments/${id}/candles?${params.toString()}`,
      );
    },
    enabled: id.length > 0,
  });
}

export function useInstrumentSearch(search: string) {
  return useQuery({
    queryKey: ['instruments', 'search', search],
    queryFn: () =>
      apiFetch<InstrumentView[]>(
        `/instruments?search=${encodeURIComponent(search)}`,
      ),
    enabled: search.trim().length > 0,
  });
}

export function useOrders() {
  return useQuery({
    queryKey: ['orders'],
    queryFn: () => apiFetch<OrderView[]>('/orders'),
    refetchInterval: (query) =>
      (query.state.data ?? []).some((o) => o.status === 'PENDING')
        ? 20000
        : false,
  });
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

export function usePlaceOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: PlaceOrderInput) =>
      apiFetch<OrderView>('/orders', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['portfolio'] });
      qc.invalidateQueries({ queryKey: ['positions'] });
    },
  });
}

export function useCancelOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderId: string) =>
      apiFetch<OrderView>(`/orders/${orderId}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['portfolio'] });
      qc.invalidateQueries({ queryKey: ['positions'] });
    },
  });
}

export function useAddWatchlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (instrumentId: string) =>
      apiFetch<WatchlistItemView>('/watchlist', {
        method: 'POST',
        body: JSON.stringify({ instrumentId }),
      }),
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
