/**
 * DCC Lend Web — React Query Hooks
 */

import { useQuery } from '@tanstack/react-query';
import {
  fetchMarkets,
  fetchMarket,
  fetchMarketPositions,
  fetchUserPositions,
  fetchOraclePrices,
  fetchEvents,
  fetchMarketHistory,
  fetchStats,
  fetchHealth,
} from '../api/client.js';

/* ---- Markets ---- */

export function useMarkets() {
  return useQuery({
    queryKey: ['markets'],
    queryFn: fetchMarkets,
    refetchInterval: 30_000,
  });
}

export function useMarket(marketId: string) {
  return useQuery({
    queryKey: ['markets', marketId],
    queryFn: () => fetchMarket(marketId),
    enabled: !!marketId,
    refetchInterval: 15_000,
  });
}

/* ---- Positions ---- */

export function useMarketPositions(marketId: string, page = 1) {
  return useQuery({
    queryKey: ['positions', 'market', marketId, page],
    queryFn: () => fetchMarketPositions(marketId, page),
    enabled: !!marketId,
    refetchInterval: 15_000,
  });
}

export function useUserPositions(userAddress: string) {
  return useQuery({
    queryKey: ['positions', 'user', userAddress],
    queryFn: () => fetchUserPositions(userAddress),
    enabled: !!userAddress,
    refetchInterval: 15_000,
  });
}

/* ---- Oracle ---- */

export function useOraclePrices() {
  return useQuery({
    queryKey: ['oracle', 'prices'],
    queryFn: fetchOraclePrices,
    refetchInterval: 10_000,
  });
}

/* ---- Events ---- */

export function useEvents(params: {
  marketId?: string;
  userAddress?: string;
  eventType?: string;
  page?: number;
}) {
  return useQuery({
    queryKey: ['events', params],
    queryFn: () => fetchEvents(params),
    refetchInterval: 30_000,
  });
}

/* ---- History ---- */

export function useMarketHistory(marketId: string) {
  return useQuery({
    queryKey: ['history', marketId],
    queryFn: () => fetchMarketHistory(marketId),
    enabled: !!marketId,
    refetchInterval: 60_000,
  });
}

/* ---- Stats ---- */

export function useStats() {
  return useQuery({
    queryKey: ['stats'],
    queryFn: fetchStats,
    refetchInterval: 30_000,
  });
}

/* ---- Health ---- */

export function useHealth() {
  return useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
    refetchInterval: 60_000,
  });
}
