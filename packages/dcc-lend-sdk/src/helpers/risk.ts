/**
 * DCC Lending Protocol — Risk Engine
 *
 * Computes health factor, borrow power, liquidation eligibility,
 * and all risk-related derived values.
 *
 * SECURITY: This is the most critical module in the SDK.
 * Every rounding direction is chosen to protect the protocol:
 *   - Health factor rounds DOWN → positions appear less healthy
 *   - Borrow power rounds DOWN → users can borrow less
 *   - Required collateral rounds UP → users retain more collateral
 *   - Current debt rounds UP → users owe at least this much
 *
 * These conventions match the RIDE contract exactly.
 */

import {
  BPS_BASE,
  INDEX_PRECISION,
  MAX_HEALTH_FACTOR,
  MIN_DUST_AMOUNT,
} from 'dcc-lend-config';

import { divDown, divUp, mulDivDown, mulDivUp, bigintMin, bigintMax } from './math.js';

// ─── Types ─────────────────────────────────────────────────

export interface PriceData {
  /** Price in base units (e.g., USD with 6 decimals) */
  price: bigint;
  /** Number of decimals in the price value */
  priceDecimals: number;
}

export interface PositionParams {
  /** Collateral supplied (in smallest asset unit) */
  supplied: bigint;
  /** Whether collateral is enabled */
  collateralEnabled: boolean;
  /** Borrow principal at snapshot time */
  borrowPrincipal: bigint;
  /** Borrow index at snapshot time */
  borrowIndexSnapshot: bigint;
  /** Current market borrow index */
  currentBorrowIndex: bigint;
  /** Collateral asset decimals */
  collateralDecimals: number;
  /** Borrow asset decimals */
  borrowDecimals: number;
}

export interface MarketRiskParams {
  /** Maximum LTV in bps */
  maxLtvBps: bigint;
  /** Liquidation threshold in bps */
  liquidationThresholdBps: bigint;
  /** Liquidation bonus in bps */
  liquidationBonusBps: bigint;
  /** Close factor in bps */
  closeFactorBps: bigint;
}

// ─── Current Debt ──────────────────────────────────────────

/**
 * Calculate the current debt for a position.
 *
 * currentDebt = borrowPrincipal * currentBorrowIndex / borrowIndexSnapshot
 *
 * Rounding: UP — debt is never understated.
 *
 * SECURITY: If we rounded DOWN, borrowers could avoid tiny fractions
 * of interest by transacting frequently. Over time and many users,
 * this would drain the protocol.
 *
 * @returns current debt in smallest borrow asset unit
 */
export function calculateCurrentDebt(
  borrowPrincipal: bigint,
  borrowIndexSnapshot: bigint,
  currentBorrowIndex: bigint,
): bigint {
  if (borrowPrincipal === 0n) {
    return 0n;
  }

  if (borrowIndexSnapshot === 0n) {
    // SECURITY: If snapshot is 0 but principal > 0, something is very wrong
    throw new Error('calculateCurrentDebt: borrowIndexSnapshot is 0 with non-zero principal');
  }

  if (currentBorrowIndex < borrowIndexSnapshot) {
    // INVARIANT VIOLATION: index must never decrease
    throw new Error(
      `calculateCurrentDebt: currentBorrowIndex (${currentBorrowIndex}) < snapshot (${borrowIndexSnapshot})`,
    );
  }

  // Rounding: UP — debt is never understated
  return mulDivUp(borrowPrincipal, currentBorrowIndex, borrowIndexSnapshot);
}

// ─── Value Calculations ────────────────────────────────────

/**
 * Calculate the USD value of an asset amount.
 *
 * value = amount * price / 10^decimals
 *
 * @param amount - asset amount in smallest unit
 * @param price - price in price base units
 * @param assetDecimals - number of decimals in the asset
 * @param roundUp - if true, round UP; if false, round DOWN
 */
function calculateValue(
  amount: bigint,
  price: bigint,
  assetDecimals: number,
  roundUp: boolean,
): bigint {
  if (amount === 0n) return 0n;
  const decimalsFactor = 10n ** BigInt(assetDecimals);
  return roundUp
    ? mulDivUp(amount, price, decimalsFactor)
    : mulDivDown(amount, price, decimalsFactor);
}

// ─── Health Factor ─────────────────────────────────────────

/**
 * Calculate the health factor of a position.
 *
 * healthFactor = (collateralValue * liquidationThresholdBps) / debtValue
 *
 * Scaled to BPS_BASE: 10000 = 1.0
 *   - >= 10000 → healthy
 *   - < 10000 → liquidatable
 *
 * Rounding: DOWN — health is never overstated.
 * A position that is exactly at the threshold will round down to
 * < 10000 and be eligible for liquidation. This is intentional
 * and conservative.
 *
 * If debt is 0, returns MAX_HEALTH_FACTOR (effectively infinite).
 */
export function calculateHealthFactor(params: {
  supplied: bigint;
  collateralEnabled: boolean;
  currentDebt: bigint;
  collateralPrice: bigint;
  borrowPrice: bigint;
  collateralDecimals: number;
  borrowDecimals: number;
  liquidationThresholdBps: bigint;
}): bigint {
  const {
    supplied,
    collateralEnabled,
    currentDebt,
    collateralPrice,
    borrowPrice,
    collateralDecimals,
    borrowDecimals,
    liquidationThresholdBps,
  } = params;

  // No debt → infinite health
  if (currentDebt === 0n) {
    return MAX_HEALTH_FACTOR;
  }

  // No collateral or collateral disabled → zero health (immediately liquidatable)
  if (supplied === 0n || !collateralEnabled) {
    return 0n;
  }

  // collateralValue (rounded DOWN — conservative for numerator)
  const collateralValue = calculateValue(supplied, collateralPrice, collateralDecimals, false);

  // debtValue (rounded UP — conservative for denominator)
  const debtValue = calculateValue(currentDebt, borrowPrice, borrowDecimals, true);

  if (debtValue === 0n) {
    // Edge case: debt is non-zero but value rounds to 0 (extremely small debt with low price)
    // Return max health — this position is effectively debt-free in value terms
    return MAX_HEALTH_FACTOR;
  }

  // healthFactor = collateralValue * liquidationThresholdBps / debtValue
  // Since liquidationThresholdBps is already in BPS (e.g. 8000 = 80%), the result
  // is naturally scaled to BPS: 10000 = 1.0, so no extra BPS_BASE in denominator.
  // Rounding: DOWN — health never overstated
  return mulDivDown(collateralValue, liquidationThresholdBps, debtValue);
}

// ─── Borrow Power ──────────────────────────────────────────

/**
 * Calculate remaining borrow power in value terms (price base units).
 *
 * borrowPower = (collateralValue * maxLtvBps / BPS_BASE) - currentDebtValue
 *
 * Rounding: DOWN for collateral power, UP for debt value.
 * Net effect: borrow power is conservative (never overstated).
 *
 * Returns 0 if borrow power is negative (already over-leveraged).
 */
export function calculateBorrowPower(params: {
  supplied: bigint;
  collateralEnabled: boolean;
  currentDebt: bigint;
  collateralPrice: bigint;
  borrowPrice: bigint;
  collateralDecimals: number;
  borrowDecimals: number;
  maxLtvBps: bigint;
}): bigint {
  const {
    supplied,
    collateralEnabled,
    currentDebt,
    collateralPrice,
    borrowPrice,
    collateralDecimals,
    borrowDecimals,
    maxLtvBps,
  } = params;

  if (!collateralEnabled || supplied === 0n) {
    return 0n;
  }

  // Collateral value (rounded DOWN)
  const collateralValue = calculateValue(supplied, collateralPrice, collateralDecimals, false);

  // Max borrow value = collateralValue * maxLTV / BPS_BASE
  // Rounding: DOWN — conservative
  const maxBorrowValue = mulDivDown(collateralValue, maxLtvBps, BPS_BASE);

  // Current debt value (rounded UP — conservative)
  const debtValue = calculateValue(currentDebt, borrowPrice, borrowDecimals, true);

  // Borrow power = max - used, floored at 0
  if (maxBorrowValue <= debtValue) {
    return 0n;
  }

  return maxBorrowValue - debtValue;
}

// ─── Max Borrowable ────────────────────────────────────────

/**
 * Calculate the maximum amount a user can borrow in borrow asset units.
 *
 * maxBorrow = borrowPowerValue * 10^borrowDecimals / borrowPrice
 *
 * Rounding: DOWN — user can never borrow more than safe.
 */
export function calculateMaxBorrowable(params: {
  supplied: bigint;
  collateralEnabled: boolean;
  currentDebt: bigint;
  collateralPrice: bigint;
  borrowPrice: bigint;
  collateralDecimals: number;
  borrowDecimals: number;
  maxLtvBps: bigint;
  borrowCap: bigint;
  totalBorrowed: bigint;
}): bigint {
  const {
    borrowPrice,
    borrowDecimals,
    borrowCap,
    totalBorrowed,
  } = params;

  if (borrowPrice === 0n) {
    return 0n;
  }

  const borrowPower = calculateBorrowPower(params);
  if (borrowPower === 0n) {
    return 0n;
  }

  const decimalsFactor = 10n ** BigInt(borrowDecimals);

  // Max from borrow power
  // Rounding: DOWN — conservative
  const maxFromPower = mulDivDown(borrowPower, decimalsFactor, borrowPrice);

  // Max from borrow cap
  const remainingCap = borrowCap > totalBorrowed ? borrowCap - totalBorrowed : 0n;

  // Return the minimum of the two constraints
  return bigintMin(maxFromPower, remainingCap);
}

// ─── Max Withdrawable ──────────────────────────────────────

/**
 * Calculate the maximum amount of collateral a user can withdraw.
 *
 * If no active borrow: maxWithdrawable = supplied
 * If active borrow: must retain enough collateral for health factor >= 1.0
 *
 * requiredCollateralValue = debtValue * BPS_BASE / liquidationThresholdBps
 * requiredCollateral = requiredCollateralValue * 10^collateralDecimals / collateralPrice
 * maxWithdrawable = supplied - requiredCollateral
 *
 * Rounding: requiredCollateral rounds UP (user retains at least enough).
 */
export function calculateMaxWithdrawable(params: {
  supplied: bigint;
  currentDebt: bigint;
  collateralPrice: bigint;
  borrowPrice: bigint;
  collateralDecimals: number;
  borrowDecimals: number;
  liquidationThresholdBps: bigint;
}): bigint {
  const {
    supplied,
    currentDebt,
    collateralPrice,
    borrowPrice,
    collateralDecimals,
    borrowDecimals,
    liquidationThresholdBps,
  } = params;

  // No debt → can withdraw everything
  if (currentDebt === 0n) {
    return supplied;
  }

  if (collateralPrice === 0n) {
    // Cannot compute — reject by returning 0
    return 0n;
  }

  // Debt value (rounded UP — conservative for required collateral calc)
  const debtValue = calculateValue(currentDebt, borrowPrice, borrowDecimals, true);

  // Required collateral value to maintain health >= 1.0
  // requiredValue = debtValue * BPS_BASE / liquidationThresholdBps
  // Rounding: UP — must retain at least this much value
  const requiredCollateralValue = mulDivUp(debtValue, BPS_BASE, liquidationThresholdBps);

  // Convert to collateral units
  const decimalsFactor = 10n ** BigInt(collateralDecimals);
  // Rounding: UP — must retain at least this many units
  const requiredCollateral = mulDivUp(requiredCollateralValue, decimalsFactor, collateralPrice);

  if (requiredCollateral >= supplied) {
    return 0n;
  }

  return supplied - requiredCollateral;
}

// ─── Liquidation ───────────────────────────────────────────

/**
 * Check if a position is eligible for liquidation.
 *
 * @returns true if health factor < BPS_BASE (< 1.0)
 */
export function isLiquidatable(healthFactor: bigint): boolean {
  return healthFactor < BPS_BASE;
}

/**
 * Liquidation quote — calculate the amounts involved in a partial liquidation.
 *
 * SECURITY: This is a critical function. Incorrect liquidation math can:
 * - Allow profit extraction via favorable rounding
 * - Leave the protocol with bad debt
 * - Allow griefing via repeated micro-liquidations
 */
export interface LiquidationQuote {
  /** Maximum debt the liquidator can repay */
  maxRepay: bigint;
  /** Collateral the liquidator would receive for maxRepay */
  collateralSeized: bigint;
  /** Whether this is a full position close (dust cleanup) */
  isFullClose: boolean;
}

export function calculateLiquidationQuote(params: {
  currentDebt: bigint;
  supplied: bigint;
  collateralPrice: bigint;
  borrowPrice: bigint;
  collateralDecimals: number;
  borrowDecimals: number;
  closeFactorBps: bigint;
  liquidationBonusBps: bigint;
}): LiquidationQuote {
  const {
    currentDebt,
    supplied,
    collateralPrice,
    borrowPrice,
    collateralDecimals,
    borrowDecimals,
    closeFactorBps,
    liquidationBonusBps,
  } = params;

  if (currentDebt === 0n || supplied === 0n) {
    return { maxRepay: 0n, collateralSeized: 0n, isFullClose: false };
  }

  // Max repayable = currentDebt * closeFactor / BPS_BASE
  // Rounding: DOWN — liquidator cannot repay more than close factor allows
  let maxRepay = mulDivDown(currentDebt, closeFactorBps, BPS_BASE);

  // Check if remaining debt after max repay would be dust
  const remainingDebt = currentDebt - maxRepay;
  const isFullClose = remainingDebt < MIN_DUST_AMOUNT;
  if (isFullClose) {
    // Force full close to prevent griefing via dust positions
    maxRepay = currentDebt;
  }

  // Calculate collateral to seize
  // debtValueRepaid = maxRepay * borrowPrice / 10^borrowDecimals
  // Rounding: DOWN for value (conservative for collateral calculation)
  const borrowDecimalsFactor = 10n ** BigInt(borrowDecimals);
  const debtValueRepaid = mulDivDown(maxRepay, borrowPrice, borrowDecimalsFactor);

  // collateralSeized = debtValueRepaid * (BPS_BASE + bonus) / collateralPrice * 10^collateralDecimals / BPS_BASE
  // Rounding: DOWN — liquidator cannot seize more than fair value
  const collateralDecimalsFactor = 10n ** BigInt(collateralDecimals);
  let collateralSeized = mulDivDown(
    debtValueRepaid * (BPS_BASE + liquidationBonusBps),
    collateralDecimalsFactor,
    collateralPrice * BPS_BASE,
  );

  // SECURITY: Cap collateral seized at available supply
  // If collateral is insufficient, liquidator gets less (bad debt scenario)
  collateralSeized = bigintMin(collateralSeized, supplied);

  return {
    maxRepay,
    collateralSeized,
    isFullClose,
  };
}

/**
 * Calculate health factor after a hypothetical liquidation.
 * Used to verify that liquidation improves (or at least doesn't worsen) the position.
 */
export function healthFactorAfterLiquidation(params: {
  suppliedBefore: bigint;
  currentDebtBefore: bigint;
  collateralSeized: bigint;
  debtRepaid: bigint;
  collateralPrice: bigint;
  borrowPrice: bigint;
  collateralDecimals: number;
  borrowDecimals: number;
  liquidationThresholdBps: bigint;
}): bigint {
  const {
    suppliedBefore,
    currentDebtBefore,
    collateralSeized,
    debtRepaid,
    collateralPrice,
    borrowPrice,
    collateralDecimals,
    borrowDecimals,
    liquidationThresholdBps,
  } = params;

  const suppliedAfter = suppliedBefore - collateralSeized;
  const debtAfter = currentDebtBefore - debtRepaid;

  return calculateHealthFactor({
    supplied: bigintMax(suppliedAfter, 0n),
    collateralEnabled: true,
    currentDebt: bigintMax(debtAfter, 0n),
    collateralPrice,
    borrowPrice,
    collateralDecimals,
    borrowDecimals,
    liquidationThresholdBps,
  });
}
