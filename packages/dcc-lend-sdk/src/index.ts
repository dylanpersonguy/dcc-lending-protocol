/**
 * DCC Lending Protocol — SDK Entry Point
 */

// Math & Risk Helpers
export {
  divDown,
  divUp,
  mulDivDown,
  mulDivUp,
  bpsMulDown,
  bpsMulUp,
  clamp,
  bigintMin,
  bigintMax,
  absDiff,
  isWithinBpsTolerance,
} from './helpers/math.js';

export {
  calculateUtilization,
  calculateBorrowRatePerYear,
  calculateSupplyRatePerYear,
  borrowRatePerSecond,
  calculateAccrualFactor,
  calculateNewBorrowIndex,
  calculateInterestAccrued,
  calculateReservesAccrued,
  performAccrual,
} from './helpers/interest.js';

export type { RateModelParams, AccrualResult } from './helpers/interest.js';

export {
  calculateCurrentDebt,
  calculateHealthFactor,
  calculateBorrowPower,
  calculateMaxBorrowable,
  calculateMaxWithdrawable,
  isLiquidatable,
  calculateLiquidationQuote,
  healthFactorAfterLiquidation,
} from './helpers/risk.js';

export type { PriceData, PositionParams, MarketRiskParams, LiquidationQuote } from './helpers/risk.js';

// Formatting
export {
  formatBps,
  formatAssetAmount,
  formatAssetAmountTrimmed,
  parseAssetAmount,
  formatHealthFactor,
  formatUsd,
  abbreviateNumber,
} from './helpers/format.js';

// Transaction Builders
export {
  buildDepositTx,
  buildWithdrawTx,
  buildBorrowTx,
  buildRepayTx,
  buildLiquidateTx,
} from './builders/index.js';

export type { InvokeScriptTx } from './builders/transactions.js';

// Types
export type {
  OraclePrice,
  OraclePriceValidation,
  TxAction,
  TxParams,
  DepositParams,
  WithdrawParams,
  BorrowParams,
  RepayParams,
  LiquidateParams,
  MarketView,
  PositionView,
  ProtocolEvent,
  DepositEvent,
  WithdrawEvent,
  BorrowEvent,
  RepayEvent,
  LiquidationEventData,
  AdminRole,
  RoleTransferProposal,
} from './types/index.js';

// Config
export { loadSdkConfig, SdkConfigSchema } from './config/index.js';
export type { SdkConfig } from './config/index.js';
