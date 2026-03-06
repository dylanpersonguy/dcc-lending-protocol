/**
 * DCC Lending Protocol — Indexer Types
 */

/* ------------------------------------------------------------------ */
/*  DB Row Types                                                       */
/* ------------------------------------------------------------------ */

export interface MarketRow {
  id: string;
  collateralAsset: string;
  borrowAsset: string;
  collateralDecimals: number;
  borrowDecimals: number;
  totalSupplied: string; // bigint as string for DB
  totalBorrowed: string;
  totalReserves: string;
  borrowIndex: string;
  supplyIndex: string;
  lastAccrualTimestamp: number;
  liquidationThresholdBps: number;
  liquidationBonusBps: number;
  closeFactorBps: number;
  collateralFactorBps: number;
  reserveFactorBps: number;
  paused: boolean;
  updatedAtBlock: number;
  updatedAtTimestamp: number;
}

export interface PositionRow {
  id: number;
  marketId: string;
  userAddress: string;
  supplied: string;
  borrowShares: string;
  collateralEnabled: boolean;
  updatedAtBlock: number;
  updatedAtTimestamp: number;
}

export interface OraclePriceRow {
  id: number;
  assetId: string;
  price: string;
  decimals: number;
  updatedAtBlock: number;
  updatedAtTimestamp: number;
}

export interface EventRow {
  id: number;
  txId: string;
  blockHeight: number;
  timestamp: number;
  eventType: EventType;
  marketId: string;
  userAddress: string;
  amount: string;
  extraData: string | null; // JSON blob
}

export type EventType =
  | 'deposit'
  | 'withdraw'
  | 'borrow'
  | 'repay'
  | 'liquidation'
  | 'price_update'
  | 'accrual'
  | 'market_created'
  | 'config_change';

export interface MarketSnapshotRow {
  id: number;
  marketId: string;
  totalSupplied: string;
  totalBorrowed: string;
  totalReserves: string;
  borrowIndex: string;
  supplyIndex: string;
  utilizationBps: number;
  borrowRateBps: number;
  supplyRateBps: number;
  snapshotTimestamp: number;
  snapshotBlock: number;
}

/* ------------------------------------------------------------------ */
/*  API Response Types                                                 */
/* ------------------------------------------------------------------ */

export interface MarketApiResponse {
  id: string;
  collateralAsset: string;
  borrowAsset: string;
  totalSupplied: string;
  totalBorrowed: string;
  totalReserves: string;
  utilizationBps: number;
  borrowRateBps: number;
  supplyRateBps: number;
  liquidationThresholdBps: number;
  liquidationBonusBps: number;
  closeFactorBps: number;
  paused: boolean;
}

export interface PositionApiResponse {
  marketId: string;
  userAddress: string;
  supplied: string;
  currentDebt: string;
  healthFactor: number;
  collateralEnabled: boolean;
}

export interface EventApiResponse {
  txId: string;
  blockHeight: number;
  timestamp: number;
  eventType: EventType;
  marketId: string;
  userAddress: string;
  amount: string;
  extraData: Record<string, unknown> | null;
}

export interface HistoricalSnapshotApiResponse {
  marketId: string;
  totalSupplied: string;
  totalBorrowed: string;
  utilizationBps: number;
  borrowRateBps: number;
  supplyRateBps: number;
  timestamp: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

/* ------------------------------------------------------------------ */
/*  Indexer state                                                       */
/* ------------------------------------------------------------------ */

export interface IndexerState {
  lastProcessedHeight: number;
  lastProcessedTimestamp: number;
}

export interface BlockDataEntry {
  key: string;
  type: 'integer' | 'string' | 'boolean' | 'binary';
  value: string | number | boolean;
}

export interface BlockTransaction {
  id: string;
  type: number;
  height: number;
  timestamp: number;
  sender: string;
  dApp?: string;
  call?: {
    function: string;
    args: Array<{ type: string; value: string | number | boolean }>;
  };
  payment?: Array<{ assetId: string | null; amount: number }>;
  stateChanges?: {
    data: BlockDataEntry[];
    transfers: Array<{ address: string; asset: string | null; amount: number }>;
  };
}
