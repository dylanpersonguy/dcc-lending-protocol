/**
 * DCC Lending Protocol — SDK Type Definitions
 *
 * Core types used throughout the SDK, distinct from config schemas.
 * These represent runtime data structures for protocol interaction.
 */

// ─── Oracle Types ──────────────────────────────────────────

export interface OraclePrice {
  /** Asset identifier */
  assetId: string;
  /** Price in base units (e.g., USD with 6 decimals) */
  price: bigint;
  /** Publication timestamp in milliseconds */
  timestamp: bigint;
  /** Publisher address */
  publisher: string;
}

export interface OraclePriceValidation {
  /** Whether the price is valid for use */
  isValid: boolean;
  /** Validation error message, if invalid */
  error?: string;
  /** Individual check results */
  checks: {
    exists: boolean;
    positive: boolean;
    notStale: boolean;
    publisherAuthorized: boolean;
  };
}

// ─── Transaction Types ─────────────────────────────────────

export type TxAction =
  | 'deposit'
  | 'withdraw'
  | 'borrow'
  | 'repay'
  | 'liquidate'
  | 'addMarket'
  | 'updateRiskParam'
  | 'pause'
  | 'unpause'
  | 'proposeRole'
  | 'acceptRole'
  | 'withdrawReserves'
  | 'updateOraclePrice';

export interface TxParams {
  /** The action to perform */
  action: TxAction;
  /** Sender's public key */
  senderPublicKey: string;
  /** Target contract address */
  contractAddress: string;
  /** Chain ID */
  chainId: string;
  /** Timestamp override (for testing) */
  timestamp?: number;
}

export interface DepositParams extends TxParams {
  action: 'deposit';
  marketId: string;
  /** Amount in smallest asset unit, attached as payment */
  amount: bigint;
  /** Collateral asset ID */
  assetId: string;
}

export interface WithdrawParams extends TxParams {
  action: 'withdraw';
  marketId: string;
  amount: bigint;
}

export interface BorrowParams extends TxParams {
  action: 'borrow';
  marketId: string;
  amount: bigint;
}

export interface RepayParams extends TxParams {
  action: 'repay';
  marketId: string;
  /** Amount in smallest asset unit, attached as payment */
  amount: bigint;
  /** Borrow asset ID */
  assetId: string;
}

export interface LiquidateParams extends TxParams {
  action: 'liquidate';
  marketId: string;
  /** Address of the borrower being liquidated */
  borrowerAddress: string;
  /** Amount of debt to repay, attached as payment */
  repayAmount: bigint;
  /** Borrow asset ID */
  assetId: string;
}

// ─── Market View Types ─────────────────────────────────────

export interface MarketView {
  marketId: string;
  collateralAssetId: string;
  borrowAssetId: string;
  collateralDecimals: number;
  borrowDecimals: number;

  // State
  totalSupplied: bigint;
  totalBorrowed: bigint;
  totalReserves: bigint;
  borrowIndex: bigint;
  lastAccrualTimestamp: bigint;

  // Risk params
  maxLtvBps: bigint;
  liquidationThresholdBps: bigint;
  liquidationBonusBps: bigint;
  reserveFactorBps: bigint;
  closeFactorBps: bigint;
  supplyCap: bigint;
  borrowCap: bigint;

  // Rate model
  baseRateBps: bigint;
  slope1Bps: bigint;
  slope2Bps: bigint;
  kinkUtilizationBps: bigint;

  // Computed
  utilizationBps: bigint;
  borrowRateBps: bigint;
  supplyRateBps: bigint;

  // Pause state
  paused: boolean;
  borrowPaused: boolean;
  withdrawPaused: boolean;
  liquidationPaused: boolean;

  // Oracle
  collateralPrice: bigint;
  borrowPrice: bigint;
  pricesTimestamp: bigint;
}

export interface PositionView {
  marketId: string;
  userAddress: string;
  supplied: bigint;
  collateralEnabled: boolean;
  borrowPrincipal: bigint;
  borrowIndexSnapshot: bigint;
  currentDebt: bigint;
  healthFactor: bigint;
  borrowPower: bigint;
  maxWithdrawable: bigint;
  maxBorrowable: bigint;
  lastActionTimestamp: bigint;
}

// ─── Event Types ───────────────────────────────────────────

export interface ProtocolEvent {
  txId: string;
  type: TxAction;
  marketId: string;
  timestamp: bigint;
}

export interface DepositEvent extends ProtocolEvent {
  type: 'deposit';
  user: string;
  amount: bigint;
}

export interface WithdrawEvent extends ProtocolEvent {
  type: 'withdraw';
  user: string;
  amount: bigint;
}

export interface BorrowEvent extends ProtocolEvent {
  type: 'borrow';
  user: string;
  amount: bigint;
  newDebt: bigint;
}

export interface RepayEvent extends ProtocolEvent {
  type: 'repay';
  user: string;
  amount: bigint;
  remainingDebt: bigint;
}

export interface LiquidationEventData extends ProtocolEvent {
  type: 'liquidate';
  borrower: string;
  liquidator: string;
  debtRepaid: bigint;
  collateralSeized: bigint;
}

// ─── Admin Types ───────────────────────────────────────────

export type AdminRole =
  | 'protocol_admin'
  | 'risk_admin'
  | 'oracle_admin'
  | 'pause_guardian'
  | 'treasury_admin';

export interface RoleTransferProposal {
  role: AdminRole;
  currentHolder: string;
  proposedHolder: string;
  proposedAt: bigint;
}
