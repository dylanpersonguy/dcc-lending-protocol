/**
 * DCC Lending Protocol — Oracle Publisher Types
 */

/** Configuration for a price source */
export interface PriceSourceConfig {
  /** Unique source identifier */
  id: string;
  /** Source type: 'binance' | 'coingecko' | 'manual' */
  type: string;
  /** API endpoint */
  endpoint: string;
  /** Trading pair or coin ID */
  symbol: string;
  /** Request timeout in ms */
  timeoutMs: number;
}

/** Configuration for an asset to track */
export interface AssetOracleConfig {
  /** Asset identifier (on-chain asset ID or 'WAVES') */
  assetId: string;
  /** Human-readable name */
  name: string;
  /** Price sources (priority order) */
  sources: PriceSourceConfig[];
  /** Maximum staleness in seconds before on-chain update is forced */
  maxStalenessSeconds: number;
  /** Minimum deviation (BPS) to trigger an on-chain update */
  deviationThresholdBps: number;
  /** Maximum allowed single-update deviation (circuit breaker, BPS) */
  maxDeviationBps: number;
  /** Price decimals for on-chain storage */
  priceDecimals: number;
}

/** Oracle publisher configuration */
export interface OracleConfig {
  /** DecentralChain node URL */
  nodeUrl: string;
  /** Chain ID */
  chainId: string;
  /** Oracle feeder account seed phrase */
  feederSeed: string;
  /** Lending pool contract address */
  contractAddress: string;
  /** Assets to track */
  assets: AssetOracleConfig[];
  /** Polling interval in ms */
  pollIntervalMs: number;
  /** Fee for each price update transaction */
  txFee: number;
}

/** Fetched price result from a source */
export interface FetchedPrice {
  /** Source ID */
  sourceId: string;
  /** Price in USD (floating point) */
  priceUsd: number;
  /** Timestamp of the price */
  timestamp: number;
  /** Whether the fetch was successful */
  success: boolean;
  /** Error message if failed */
  error?: string;
}

/** On-chain price state */
export interface OnChainPriceState {
  assetId: string;
  price: bigint;
  timestamp: number;
}

/** Price update decision */
export interface PriceUpdateDecision {
  assetId: string;
  shouldUpdate: boolean;
  reason: string;
  newPrice: bigint;
  oldPrice: bigint;
  deviationBps: number;
}
