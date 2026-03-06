/**
 * DCC Lending Protocol — Core Constants
 *
 * All numeric constants used across the protocol.
 * These MUST match the values used in RIDE contracts exactly.
 *
 * SECURITY: Changing any of these values without corresponding
 * contract changes will cause SDK/contract state mismatch.
 */

// ─── Basis Points ──────────────────────────────────────────
/** 100% expressed in basis points */
export const BPS_BASE = 10_000n;

/** Minimum allowable maxLTV in bps (1%) */
export const MIN_MAX_LTV_BPS = 100n;

/** Maximum allowable maxLTV in bps (94%) */
export const MAX_MAX_LTV_BPS = 9_400n;

/** Maximum allowable liquidation threshold in bps (95%) */
export const MAX_LIQUIDATION_THRESHOLD_BPS = 9_500n;

/** Maximum allowable liquidation bonus in bps (20%) */
export const MAX_LIQUIDATION_BONUS_BPS = 2_000n;

/** Maximum allowable reserve factor in bps (50%) */
export const MAX_RESERVE_FACTOR_BPS = 5_000n;

/** Minimum close factor in bps (25%) */
export const MIN_CLOSE_FACTOR_BPS = 2_500n;

/** Maximum close factor in bps (100%) */
export const MAX_CLOSE_FACTOR_BPS = 10_000n;

// ─── Index Precision ───────────────────────────────────────
/**
 * 18-decimal fixed-point precision for the borrow index.
 * Starting value = 1.0 = 10^18.
 *
 * SECURITY: Using lower precision risks rounding loss during
 * accrual over short intervals. 18 decimals provides sufficient
 * granularity for per-second compounding.
 */
export const INDEX_PRECISION = 1_000_000_000_000_000_000n; // 10^18

// ─── Time ──────────────────────────────────────────────────
/**
 * Seconds in a year (365 days, no leap year adjustment).
 * Used for annualized rate calculations.
 *
 * SECURITY: Consistent with RIDE contract. Using 365.25 would
 * cause mismatch between on-chain and off-chain calculations.
 */
export const SECONDS_PER_YEAR = 31_536_000n;

/** Milliseconds per second */
export const MS_PER_SECOND = 1_000n;

// ─── Position Limits ───────────────────────────────────────
/**
 * Minimum meaningful position size.
 * Positions below this are considered dust and may be
 * force-closed during liquidation.
 */
export const MIN_DUST_AMOUNT = 1_000n;

/**
 * Sentinel value representing infinite health factor
 * (when user has zero debt).
 */
export const MAX_HEALTH_FACTOR = 2_147_483_647n;

// ─── Oracle ────────────────────────────────────────────────
/** Default oracle staleness limit: 5 minutes in ms */
export const DEFAULT_STALENESS_LIMIT_MS = 300_000n;

/** Default oracle heartbeat: 1 minute in ms */
export const DEFAULT_HEARTBEAT_MS = 60_000n;

/** Default deviation threshold: 50 bps (0.5%) */
export const DEFAULT_DEVIATION_THRESHOLD_BPS = 50n;

/** Maximum allowed price change in single update: 5000 bps (50%) — circuit breaker */
export const MAX_PRICE_CHANGE_BPS = 5_000n;

// ─── Precision Helpers ─────────────────────────────────────
/** Price decimals — all prices stored with 6 decimal places */
export const PRICE_DECIMALS = 6;

/** 10^6 as bigint for price math */
export const PRICE_PRECISION = 1_000_000n;
