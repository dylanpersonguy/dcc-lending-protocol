/**
 * DCC Lend Web — API Client
 *
 * Fetch wrapper for the indexer REST API.
 */

import type {
  MarketData,
  PositionData,
  OraclePriceData,
  EventData,
  SnapshotData,
  StatsData,
  ApiResponse,
  PaginatedResponse,
} from '../types/index.js';

const BASE_URL = '/api/v1';

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

/* ---- Markets ---- */

export async function fetchMarkets(): Promise<MarketData[]> {
  const res = await fetchJson<ApiResponse<MarketData[]>>(`${BASE_URL}/markets`);
  return res.data;
}

export async function fetchMarket(marketId: string): Promise<MarketData> {
  const res = await fetchJson<ApiResponse<MarketData>>(`${BASE_URL}/markets/${marketId}`);
  return res.data;
}

/* ---- Positions ---- */

export async function fetchMarketPositions(
  marketId: string,
  page = 1,
  pageSize = 50,
): Promise<PaginatedResponse<PositionData>> {
  return fetchJson<PaginatedResponse<PositionData>>(
    `${BASE_URL}/markets/${marketId}/positions?page=${page}&pageSize=${pageSize}`,
  );
}

export async function fetchUserPositions(userAddress: string): Promise<PositionData[]> {
  const res = await fetchJson<ApiResponse<PositionData[]>>(
    `${BASE_URL}/users/${userAddress}/positions`,
  );
  return res.data;
}

export async function fetchPosition(
  marketId: string,
  userAddress: string,
): Promise<PositionData> {
  const res = await fetchJson<ApiResponse<PositionData>>(
    `${BASE_URL}/markets/${marketId}/positions/${userAddress}`,
  );
  return res.data;
}

/* ---- Oracle ---- */

export async function fetchOraclePrices(): Promise<OraclePriceData[]> {
  const res = await fetchJson<ApiResponse<OraclePriceData[]>>(`${BASE_URL}/oracle/prices`);
  return res.data;
}

/* ---- Events ---- */

export async function fetchEvents(params: {
  marketId?: string;
  userAddress?: string;
  eventType?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResponse<EventData>> {
  const qs = new URLSearchParams();
  if (params.marketId) qs.set('marketId', params.marketId);
  if (params.userAddress) qs.set('userAddress', params.userAddress);
  if (params.eventType) qs.set('eventType', params.eventType);
  qs.set('page', String(params.page ?? 1));
  qs.set('pageSize', String(params.pageSize ?? 50));
  return fetchJson<PaginatedResponse<EventData>>(`${BASE_URL}/events?${qs.toString()}`);
}

/* ---- History ---- */

export async function fetchMarketHistory(
  marketId: string,
  from?: number,
  to?: number,
): Promise<SnapshotData[]> {
  const qs = new URLSearchParams();
  if (from) qs.set('from', String(from));
  if (to) qs.set('to', String(to));
  const res = await fetchJson<ApiResponse<SnapshotData[]>>(
    `${BASE_URL}/markets/${marketId}/history?${qs.toString()}`,
  );
  return res.data;
}

/* ---- Stats ---- */

export async function fetchStats(): Promise<StatsData> {
  const res = await fetchJson<ApiResponse<StatsData>>(`${BASE_URL}/stats`);
  return res.data;
}

/* ---- Health ---- */

export async function fetchHealth(): Promise<{
  status: string;
  lastProcessedHeight: number;
  lastProcessedTimestamp: number;
}> {
  return fetchJson('/health');
}
