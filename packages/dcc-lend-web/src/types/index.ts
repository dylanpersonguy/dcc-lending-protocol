/**
 * DCC Lend Web — API Client Types
 */

export interface MarketData {
  id: string;
  collateralAsset: string;
  borrowAsset: string;
  collateralDecimals: number;
  borrowDecimals: number;
  totalSupplied: string;
  totalBorrowed: string;
  totalReserves: string;
  borrowIndex: string;
  supplyIndex: string;
  liquidationThresholdBps: number;
  liquidationBonusBps: number;
  closeFactorBps: number;
  collateralFactorBps: number;
  reserveFactorBps: number;
  paused: boolean;
  updatedAtBlock: number;
  updatedAtTimestamp: number;
}

export interface PositionData {
  id: number;
  marketId: string;
  userAddress: string;
  supplied: string;
  borrowShares: string;
  collateralEnabled: boolean;
  updatedAtBlock: number;
  updatedAtTimestamp: number;
}

export interface OraclePriceData {
  id: number;
  assetId: string;
  price: string;
  decimals: number;
  updatedAtBlock: number;
  updatedAtTimestamp: number;
}

export interface EventData {
  id: number;
  txId: string;
  blockHeight: number;
  timestamp: number;
  eventType: string;
  marketId: string;
  userAddress: string;
  amount: string;
  extraData: string | null;
}

export interface SnapshotData {
  id: number;
  marketId: string;
  totalSupplied: string;
  totalBorrowed: string;
  utilizationBps: number;
  borrowRateBps: number;
  supplyRateBps: number;
  snapshotTimestamp: number;
}

export interface StatsData {
  totalMarkets: number;
  totalSupplied: string;
  totalBorrowed: string;
  activeMarkets: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface ApiResponse<T> {
  data: T;
}
