/**
 * DCC Lending Protocol — State Key Builders
 *
 * Deterministic key generation matching the RIDE contract state schema.
 * See docs/specs/state-schema.md for full documentation.
 *
 * SECURITY: These key patterns MUST match the RIDE contract exactly.
 * Any mismatch will cause SDK to read/write wrong state.
 */

// ─── Global Config Keys ───────────────────────────────────

export const KEY_PROTOCOL_PAUSED = 'cfg_protocol_paused';
export const KEY_STALENESS_LIMIT_MS = 'cfg_staleness_limit_ms';
export const KEY_MIN_DUST_AMOUNT = 'cfg_min_dust_amount';
export const KEY_TREASURY_ADDRESS = 'cfg_treasury_address';
export const KEY_ORACLE_CONTRACT = 'cfg_oracle_contract';

// ─── Admin Role Keys ──────────────────────────────────────

export const KEY_PROTOCOL_ADMIN = 'admin_protocol_admin';
export const KEY_RISK_ADMIN = 'admin_risk_admin';
export const KEY_ORACLE_ADMIN = 'admin_oracle_admin';
export const KEY_PAUSE_GUARDIAN = 'admin_pause_guardian';
export const KEY_TREASURY_ADMIN = 'admin_treasury_admin';

export function keyPendingRole(role: string): string {
  return `admin_pending_${role}`;
}
export function keyPendingRoleProposer(role: string): string {
  return `admin_pending_${role}_proposer`;
}
export function keyPendingRoleTimestamp(role: string): string {
  return `admin_pending_${role}_timestamp`;
}

// ─── Market Config Keys ───────────────────────────────────

export function keyMarketExists(marketId: string): string {
  return `mkt_${marketId}_exists`;
}
export function keyCollateralAsset(marketId: string): string {
  return `mkt_${marketId}_collateral_asset`;
}
export function keyBorrowAsset(marketId: string): string {
  return `mkt_${marketId}_borrow_asset`;
}
export function keyCollateralDecimals(marketId: string): string {
  return `mkt_${marketId}_collateral_decimals`;
}
export function keyBorrowDecimals(marketId: string): string {
  return `mkt_${marketId}_borrow_decimals`;
}
export function keyOracleKey(marketId: string): string {
  return `mkt_${marketId}_oracle_key`;
}

// Risk parameters
export function keyMaxLtvBps(marketId: string): string {
  return `mkt_${marketId}_max_ltv_bps`;
}
export function keyLiqThresholdBps(marketId: string): string {
  return `mkt_${marketId}_liq_threshold_bps`;
}
export function keyLiqBonusBps(marketId: string): string {
  return `mkt_${marketId}_liq_bonus_bps`;
}
export function keyReserveFactorBps(marketId: string): string {
  return `mkt_${marketId}_reserve_factor_bps`;
}
export function keyCloseFactorBps(marketId: string): string {
  return `mkt_${marketId}_close_factor_bps`;
}

// Caps
export function keySupplyCap(marketId: string): string {
  return `mkt_${marketId}_supply_cap`;
}
export function keyBorrowCap(marketId: string): string {
  return `mkt_${marketId}_borrow_cap`;
}

// Interest rate model
export function keyBaseRateBps(marketId: string): string {
  return `mkt_${marketId}_base_rate_bps`;
}
export function keySlope1Bps(marketId: string): string {
  return `mkt_${marketId}_slope1_bps`;
}
export function keySlope2Bps(marketId: string): string {
  return `mkt_${marketId}_slope2_bps`;
}
export function keyKinkBps(marketId: string): string {
  return `mkt_${marketId}_kink_bps`;
}

// Market state (mutable)
export function keyTotalSupplied(marketId: string): string {
  return `mkt_${marketId}_total_supplied`;
}
export function keyTotalBorrowed(marketId: string): string {
  return `mkt_${marketId}_total_borrowed`;
}
export function keyTotalReserves(marketId: string): string {
  return `mkt_${marketId}_total_reserves`;
}
export function keyBorrowIndex(marketId: string): string {
  return `mkt_${marketId}_borrow_index`;
}
export function keyLastAccrualTs(marketId: string): string {
  return `mkt_${marketId}_last_accrual_ts`;
}

// Pause flags
export function keyMarketPaused(marketId: string): string {
  return `mkt_${marketId}_paused`;
}
export function keyBorrowPaused(marketId: string): string {
  return `mkt_${marketId}_borrow_paused`;
}
export function keyWithdrawPaused(marketId: string): string {
  return `mkt_${marketId}_withdraw_paused`;
}
export function keyLiquidationPaused(marketId: string): string {
  return `mkt_${marketId}_liquidation_paused`;
}

// ─── Position Keys ────────────────────────────────────────

export function keyPositionSupplied(marketId: string, addr: string): string {
  return `pos_${marketId}_${addr}_supplied`;
}
export function keyCollateralEnabled(marketId: string, addr: string): string {
  return `pos_${marketId}_${addr}_collateral_enabled`;
}
export function keyBorrowPrincipal(marketId: string, addr: string): string {
  return `pos_${marketId}_${addr}_borrow_principal`;
}
export function keyBorrowIndexSnapshot(marketId: string, addr: string): string {
  return `pos_${marketId}_${addr}_borrow_index_snap`;
}
export function keyLastActionTs(marketId: string, addr: string): string {
  return `pos_${marketId}_${addr}_last_action_ts`;
}

// ─── Oracle Keys (on oracle contract) ─────────────────────

export function keyOraclePrice(assetId: string): string {
  return `price_${assetId}`;
}
export function keyOracleTimestamp(assetId: string): string {
  return `timestamp_${assetId}`;
}
export function keyOraclePublisher(assetId: string): string {
  return `publisher_${assetId}`;
}
export function keyOraclePublisherAllowlist(addr: string): string {
  return `oracle_publisher_allowlist_${addr}`;
}

// ─── Event Keys ───────────────────────────────────────────

export function keyDepositEvent(txId: string, field: string): string {
  return `evt_deposit_${txId}_${field}`;
}
export function keyWithdrawEvent(txId: string, field: string): string {
  return `evt_withdraw_${txId}_${field}`;
}
export function keyBorrowEvent(txId: string, field: string): string {
  return `evt_borrow_${txId}_${field}`;
}
export function keyRepayEvent(txId: string, field: string): string {
  return `evt_repay_${txId}_${field}`;
}
export function keyLiquidationEvent(txId: string, field: string): string {
  return `evt_liq_${txId}_${field}`;
}
export function keyAccrualEvent(txId: string, field: string): string {
  return `evt_accrue_${txId}_${field}`;
}
export function keyAdminEvent(txId: string, field: string): string {
  return `evt_admin_${txId}_${field}`;
}
