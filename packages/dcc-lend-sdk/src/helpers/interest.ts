/**
 * DCC Lending Protocol — Interest Rate Model
 *
 * Implements a kinked utilization-based interest rate model.
 * This matches the RIDE contract logic exactly.
 *
 * Model:
 *   - Below kink: borrowRate = baseRate + (utilization * slope1 / kink)
 *   - Above kink: borrowRate = baseRate + slope1 + ((utilization - kink) * slope2 / (BPS_BASE - kink))
 *
 * All inputs and outputs are in basis points.
 *
 * SECURITY: All rounding is DOWN for rate calculations — the protocol
 * never overstates rates, which is conservative for displayed values.
 * However, when accruing interest, the index rounds UP to ensure the
 * protocol is never shortchanged.
 */

import { BPS_BASE, INDEX_PRECISION, SECONDS_PER_YEAR } from 'dcc-lend-config';

import { divDown, divUp, mulDivDown, mulDivUp } from './math.js';

/**
 * Parameters for the kinked interest rate model.
 */
export interface RateModelParams {
  /** Base borrow rate per year (bps) */
  baseRateBps: bigint;
  /** Slope below kink utilization (bps) */
  slope1Bps: bigint;
  /** Slope above kink utilization (bps) */
  slope2Bps: bigint;
  /** Kink utilization point (bps, where 10000 = 100%) */
  kinkUtilizationBps: bigint;
}

/**
 * Calculate utilization rate of a market.
 *
 * utilization = totalBorrowed * BPS_BASE / totalSupplied
 *
 * Rounding: DOWN — utilization is never overstated.
 *
 * @param totalBorrowed - total outstanding borrows (smallest unit)
 * @param totalSupplied - total collateral supplied (smallest unit)
 * @returns utilization in basis points (0 to 10000+)
 */
export function calculateUtilization(totalBorrowed: bigint, totalSupplied: bigint): bigint {
  // INVARIANT: If nothing is supplied, utilization is 0
  // This prevents division by zero and is the correct economic interpretation
  if (totalSupplied === 0n) {
    return 0n;
  }

  if (totalBorrowed < 0n || totalSupplied < 0n) {
    throw new Error('calculateUtilization: negative inputs');
  }

  // Rounding: DOWN — utilization never overstated
  return divDown(totalBorrowed * BPS_BASE, totalSupplied);
}

/**
 * Calculate the borrow rate per year using the kinked model.
 *
 * Rounding: DOWN — rate is never overstated for display/comparison purposes.
 *
 * @param utilization - current utilization in bps
 * @param params - rate model parameters
 * @returns annual borrow rate in basis points
 */
export function calculateBorrowRatePerYear(
  utilization: bigint,
  params: RateModelParams,
): bigint {
  if (utilization < 0n) {
    throw new Error('calculateBorrowRatePerYear: negative utilization');
  }

  const { baseRateBps, slope1Bps, slope2Bps, kinkUtilizationBps } = params;

  if (utilization <= kinkUtilizationBps) {
    // Below or at kink: linear interpolation from base to base+slope1
    // borrowRate = baseRate + (utilization * slope1 / kink)
    // Rounding: DOWN
    const variableRate = mulDivDown(utilization, slope1Bps, kinkUtilizationBps);
    return baseRateBps + variableRate;
  }

  // Above kink: steeper slope kicks in
  // borrowRate = baseRate + slope1 + ((utilization - kink) * slope2 / (BPS_BASE - kink))
  const excessUtilization = utilization - kinkUtilizationBps;
  const maxExcess = BPS_BASE - kinkUtilizationBps;

  if (maxExcess === 0n) {
    // Edge case: kink at exactly 100% — should not happen with valid config
    // but handle defensively
    return baseRateBps + slope1Bps;
  }

  // Rounding: DOWN
  const excessRate = mulDivDown(excessUtilization, slope2Bps, maxExcess);
  return baseRateBps + slope1Bps + excessRate;
}

/**
 * Calculate the supply rate per year.
 *
 * supplyRate = borrowRate * utilization * (1 - reserveFactor) / BPS_BASE
 *
 * Rounding: DOWN — supply rate is never overstated.
 * Suppliers receive at most the computed rate.
 *
 * @param borrowRateBps - annual borrow rate in bps
 * @param utilization - current utilization in bps
 * @param reserveFactorBps - protocol reserve factor in bps
 * @returns annual supply rate in basis points
 */
export function calculateSupplyRatePerYear(
  borrowRateBps: bigint,
  utilization: bigint,
  reserveFactorBps: bigint,
): bigint {
  if (borrowRateBps < 0n || utilization < 0n || reserveFactorBps < 0n) {
    throw new Error('calculateSupplyRatePerYear: negative inputs');
  }

  // supplierShare = BPS_BASE - reserveFactorBps
  const supplierShareBps = BPS_BASE - reserveFactorBps;

  // supplyRate = borrowRate * utilization * supplierShare / (BPS_BASE * BPS_BASE)
  // Rounding: DOWN — never overstate supply rate
  return mulDivDown(
    mulDivDown(borrowRateBps, utilization, BPS_BASE),
    supplierShareBps,
    BPS_BASE,
  );
}

/**
 * Calculate the borrow rate per second from the annual rate.
 *
 * Rounding: DOWN — conservative; per-second rate is never overstated.
 * The tiny rounding loss over a year is negligible and safe.
 *
 * @param borrowRatePerYearBps - annual borrow rate in bps
 * @returns per-second borrow rate in bps
 */
export function borrowRatePerSecond(borrowRatePerYearBps: bigint): bigint {
  return divDown(borrowRatePerYearBps, SECONDS_PER_YEAR);
}

/**
 * Calculate the accrual factor over an elapsed time period.
 *
 * accrualFactor = INDEX_PRECISION + (ratePerSecond * elapsedSeconds * INDEX_PRECISION / BPS_BASE)
 *
 * This represents the multiplier applied to the borrow index.
 * The factor is always >= INDEX_PRECISION (>= 1.0).
 *
 * Rounding: UP — interest accrual should never be understated.
 *
 * SECURITY: Index must monotonically increase. Rounding UP ensures
 * that even for very small time intervals and very low rates, the
 * index does not remain flat (which would allow interest-free borrowing).
 *
 * @param borrowRatePerYearBps - annual borrow rate in bps
 * @param elapsedSeconds - seconds since last accrual
 * @returns accrual factor in 18-decimal fixed-point
 */
export function calculateAccrualFactor(
  borrowRatePerYearBps: bigint,
  elapsedSeconds: bigint,
): bigint {
  if (elapsedSeconds < 0n) {
    throw new Error('calculateAccrualFactor: negative elapsed time');
  }

  if (elapsedSeconds === 0n) {
    return INDEX_PRECISION; // 1.0 — no time elapsed
  }

  // interestPerUnit = rate * elapsed / SECONDS_PER_YEAR
  // Scaled to INDEX_PRECISION for precision
  // Rounding: UP — interest is never understated
  const interestScaled = mulDivUp(
    borrowRatePerYearBps * elapsedSeconds,
    INDEX_PRECISION,
    SECONDS_PER_YEAR * BPS_BASE,
  );

  return INDEX_PRECISION + interestScaled;
}

/**
 * Calculate the new borrow index after accrual.
 *
 * newIndex = currentIndex * accrualFactor / INDEX_PRECISION
 *
 * Rounding: UP — index must monotonically increase.
 *
 * SECURITY INVARIANT: newIndex >= currentIndex (always)
 * If this invariant is violated, it indicates a bug in the accrual math.
 *
 * @param currentIndex - current borrow index (18 decimals)
 * @param accrualFactor - factor from calculateAccrualFactor
 * @returns new borrow index (18 decimals)
 */
export function calculateNewBorrowIndex(
  currentIndex: bigint,
  accrualFactor: bigint,
): bigint {
  if (currentIndex < INDEX_PRECISION) {
    throw new Error('calculateNewBorrowIndex: index below initial value');
  }
  if (accrualFactor < INDEX_PRECISION) {
    throw new Error('calculateNewBorrowIndex: accrual factor below 1.0');
  }

  // Rounding: UP — index monotonically increases
  const newIndex = mulDivUp(currentIndex, accrualFactor, INDEX_PRECISION);

  // INVARIANT CHECK: index must not decrease
  if (newIndex < currentIndex) {
    throw new Error(
      `INVARIANT VIOLATION: borrow index decreased from ${currentIndex} to ${newIndex}`,
    );
  }

  return newIndex;
}

/**
 * Calculate interest accrued on total borrows.
 *
 * interestAccrued = totalBorrowed * (accrualFactor - INDEX_PRECISION) / INDEX_PRECISION
 *
 * Rounding: UP — protocol never receives less than owed interest.
 *
 * @param totalBorrowed - total outstanding borrows
 * @param accrualFactor - factor from calculateAccrualFactor
 * @returns interest amount accrued
 */
export function calculateInterestAccrued(
  totalBorrowed: bigint,
  accrualFactor: bigint,
): bigint {
  if (totalBorrowed === 0n) {
    return 0n;
  }

  const factorDelta = accrualFactor - INDEX_PRECISION;
  if (factorDelta === 0n) {
    return 0n;
  }

  // Rounding: UP — interest is never understated
  return mulDivUp(totalBorrowed, factorDelta, INDEX_PRECISION);
}

/**
 * Calculate reserves accrued from interest.
 *
 * reservesAccrued = interestAccrued * reserveFactorBps / BPS_BASE
 *
 * Rounding: DOWN — protocol reserves are conservative.
 * This slightly favors borrowers (less interest goes to reserves).
 *
 * @param interestAccrued - total interest amount accrued
 * @param reserveFactorBps - reserve factor in bps
 * @returns reserve amount to accrue
 */
export function calculateReservesAccrued(
  interestAccrued: bigint,
  reserveFactorBps: bigint,
): bigint {
  if (interestAccrued === 0n) {
    return 0n;
  }

  // Rounding: DOWN — reserves are conservative
  return mulDivDown(interestAccrued, reserveFactorBps, BPS_BASE);
}

/**
 * Perform a full accrual calculation and return all updated values.
 *
 * This is the primary function used by both the RIDE contract and
 * off-chain services to compute interest accrual.
 */
export interface AccrualResult {
  /** New borrow index (18 decimals) */
  newBorrowIndex: bigint;
  /** Interest accrued this period */
  interestAccrued: bigint;
  /** Reserves accrued this period */
  reservesAccrued: bigint;
  /** New total borrowed (principal + accrued interest) */
  newTotalBorrowed: bigint;
  /** New total reserves */
  newTotalReserves: bigint;
}

export function performAccrual(params: {
  currentBorrowIndex: bigint;
  totalBorrowed: bigint;
  totalReserves: bigint;
  borrowRatePerYearBps: bigint;
  elapsedSeconds: bigint;
  reserveFactorBps: bigint;
}): AccrualResult {
  const {
    currentBorrowIndex,
    totalBorrowed,
    totalReserves,
    borrowRatePerYearBps,
    elapsedSeconds,
    reserveFactorBps,
  } = params;

  // If no time has elapsed or no borrows, return unchanged
  if (elapsedSeconds === 0n || totalBorrowed === 0n) {
    return {
      newBorrowIndex: currentBorrowIndex,
      interestAccrued: 0n,
      reservesAccrued: 0n,
      newTotalBorrowed: totalBorrowed,
      newTotalReserves: totalReserves,
    };
  }

  const accrualFactor = calculateAccrualFactor(borrowRatePerYearBps, elapsedSeconds);
  const newBorrowIndex = calculateNewBorrowIndex(currentBorrowIndex, accrualFactor);
  const interestAccrued = calculateInterestAccrued(totalBorrowed, accrualFactor);
  const reservesAccrued = calculateReservesAccrued(interestAccrued, reserveFactorBps);

  return {
    newBorrowIndex,
    interestAccrued,
    reservesAccrued,
    newTotalBorrowed: totalBorrowed + interestAccrued,
    newTotalReserves: totalReserves + reservesAccrued,
  };
}
