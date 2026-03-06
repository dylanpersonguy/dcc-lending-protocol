/**
 * DCC Lending Protocol — Liquidator Bot Types
 */

/** Market info fetched from on-chain state */
export interface MarketInfo {
  marketId: string;
  collateralAsset: string;
  borrowAsset: string;
  collateralDecimals: number;
  borrowDecimals: number;
  maxLtvBps: bigint;
  liquidationThresholdBps: bigint;
  liquidationBonusBps: bigint;
  closeFactorBps: bigint;
  totalSupplied: bigint;
  totalBorrowed: bigint;
  borrowIndex: bigint;
  isActive: boolean;
  isPaused: boolean;
}

/** Position info for a user in a specific market */
export interface PositionInfo {
  user: string;
  marketId: string;
  supplied: bigint;
  borrowShares: bigint;
  collateralEnabled: boolean;
}

/** Evaluated position with computed health metrics */
export interface EvaluatedPosition {
  user: string;
  marketId: string;
  supplied: bigint;
  currentDebt: bigint;
  collateralEnabled: boolean;
  healthFactor: bigint;
  isLiquidatable: boolean;
  collateralValueUsd: bigint;
  debtValueUsd: bigint;
}

/** Liquidation opportunity */
export interface LiquidationOpportunity {
  user: string;
  marketId: string;
  healthFactor: bigint;
  maxRepay: bigint;
  collateralSeized: bigint;
  profitEstimateUsd: bigint;
  isFullClose: boolean;
}

/** Liquidation execution result */
export interface LiquidationResult {
  user: string;
  marketId: string;
  success: boolean;
  txId?: string;
  repayAmount: bigint;
  collateralReceived: bigint;
  error?: string;
}

/** Liquidator configuration */
export interface LiquidatorConfig {
  nodeUrl: string;
  chainId: string;
  liquidatorSeed: string;
  contractAddress: string;
  /** Market IDs to monitor */
  marketIds: string[];
  /** Polling interval in ms */
  pollIntervalMs: number;
  /** Minimum profit in USD (price precision units) to execute liquidation */
  minProfitUsd: bigint;
  /** Maximum gas fee per liquidation */
  maxTxFee: number;
  /** Enable dry-run mode (evaluate but don't execute) */
  dryRun: boolean;
}
