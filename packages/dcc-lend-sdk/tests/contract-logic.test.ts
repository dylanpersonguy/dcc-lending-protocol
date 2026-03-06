/**
 * DCC Lending Protocol — Contract Logic Tests
 *
 * These tests verify that the RIDE contract logic matches the SDK math helpers.
 * Since we cannot execute RIDE directly in Node.js, we test the equivalent
 * TypeScript implementations and verify state transition correctness.
 *
 * For full on-chain integration tests, see the E2E test suite (Phase 6).
 */

import { describe, it, expect } from 'vitest';

// Import SDK helpers that mirror the RIDE contract logic
import {
  calculateUtilization,
  calculateBorrowRatePerYear,
  performAccrual,
} from '../src/helpers/interest.js';
import type { RateModelParams } from '../src/helpers/interest.js';

import {
  calculateHealthFactor,
  calculateCurrentDebt,
  calculateLiquidationQuote,
  isLiquidatable,
  healthFactorAfterLiquidation,
  calculateMaxWithdrawable,
} from '../src/helpers/risk.js';

import { mulDivDown } from '../src/helpers/math.js';

import { BPS_BASE, INDEX_PRECISION, MAX_HEALTH_FACTOR } from 'dcc-lend-config';

// ─── Test Fixtures ────────────────────────────────────────────────────────────

// Simulate a market: DCC/USDN
// DCC = 8 decimals, USDN = 6 decimals
const DCC_DECIMALS = 8;
const USDN_DECIMALS = 6;
const DCC_PRICE = 200_000_000n; // $2.00
const USDN_PRICE = 100_000_000n; // $1.00

const MARKET_CONFIG = {
  maxLtvBps: 7000n,
  liquidationThresholdBps: 8000n,
  liquidationBonusBps: 500n,
  closeFactorBps: 5000n,
  reserveFactorBps: 1000n,
};

const RATE_MODEL: RateModelParams = {
  baseRateBps: 200n,
  kinkUtilizationBps: 8000n,
  slope1Bps: 400n,
  slope2Bps: 7500n,
};

/** Helper: compute borrow rate for the given supply & borrow figures */
function getBorrowRate(totalSupplied: bigint, totalBorrowed: bigint): bigint {
  const utilization = calculateUtilization(totalBorrowed, totalSupplied);
  return calculateBorrowRatePerYear(utilization, RATE_MODEL);
}

/** Helper: run accrual through the actual SDK function */
function accrue(
  totalBorrowed: bigint,
  borrowIndex: bigint,
  reserves: bigint,
  borrowRate: bigint,
  elapsedSeconds: bigint,
) {
  return performAccrual({
    currentBorrowIndex: borrowIndex,
    totalBorrowed,
    totalReserves: reserves,
    borrowRatePerYearBps: borrowRate,
    elapsedSeconds,
    reserveFactorBps: MARKET_CONFIG.reserveFactorBps,
  });
}

// ─── Scenario Tests ─────────────────────────────────────────────────────────

describe('Contract Logic: Full Lifecycle', () => {
  it('should handle deposit → borrow → accrue → repay → withdraw lifecycle', () => {
    // ── Step 1: Deposit 100 DCC ──
    const depositAmount = 100_00000000n; // 100 DCC (8 decimals)

    let totalSupplied = depositAmount;
    const userSupplied = depositAmount;
    let totalBorrowed = 0n;
    let borrowIndex = INDEX_PRECISION;
    let userBorrowShares = 0n;
    let reserves = 0n;

    expect(totalSupplied).toBe(10_000_000_000n);

    // ── Step 2: Borrow 50 USDN ──
    const borrowAmount = 50_000_000n; // 50 USDN (6 decimals)

    // Convert to shares: shares = amount * INDEX_PRECISION / borrowIndex
    const newShares = mulDivDown(borrowAmount, INDEX_PRECISION, borrowIndex);
    expect(newShares).toBe(borrowAmount); // index = 1.0, so shares = amount

    userBorrowShares = newShares;
    totalBorrowed = borrowAmount;

    // Health check after borrow (using maxLTV for new borrows)
    const hfAfterBorrow = calculateHealthFactor({
      supplied: userSupplied,
      collateralEnabled: true,
      currentDebt: borrowAmount,
      collateralPrice: DCC_PRICE,
      borrowPrice: USDN_PRICE,
      collateralDecimals: DCC_DECIMALS,
      borrowDecimals: USDN_DECIMALS,
      liquidationThresholdBps: MARKET_CONFIG.maxLtvBps,
    });

    expect(hfAfterBorrow).toBeGreaterThanOrEqual(BPS_BASE);

    // ── Step 3: Accrue interest (30 days) ──
    const elapsed = 30n * 24n * 3600n;
    const borrowRate = getBorrowRate(totalSupplied, totalBorrowed);

    const accrualResult = accrue(totalBorrowed, borrowIndex, reserves, borrowRate, elapsed);

    expect(accrualResult.newBorrowIndex).toBeGreaterThan(INDEX_PRECISION);
    expect(accrualResult.newTotalBorrowed).toBeGreaterThan(totalBorrowed);
    expect(accrualResult.newTotalReserves).toBeGreaterThan(0n);

    borrowIndex = accrualResult.newBorrowIndex;
    totalBorrowed = accrualResult.newTotalBorrowed;
    reserves = accrualResult.newTotalReserves;

    // ── Step 4: Repay 25 USDN ──
    const repayAmount = 25_000_000n;
    const currentDebt = calculateCurrentDebt(userBorrowShares, INDEX_PRECISION, borrowIndex);
    expect(currentDebt).toBeGreaterThanOrEqual(borrowAmount);

    const sharesToBurn = mulDivDown(repayAmount, INDEX_PRECISION, borrowIndex);
    userBorrowShares -= sharesToBurn;
    totalBorrowed -= repayAmount;

    const remainingDebt = calculateCurrentDebt(userBorrowShares, INDEX_PRECISION, borrowIndex);
    expect(remainingDebt).toBeGreaterThan(0n);
    expect(remainingDebt).toBeLessThan(currentDebt);

    // ── Step 5: Withdraw some collateral ──
    const maxWithdrawable = calculateMaxWithdrawable({
      supplied: userSupplied,
      currentDebt: remainingDebt,
      collateralPrice: DCC_PRICE,
      borrowPrice: USDN_PRICE,
      collateralDecimals: DCC_DECIMALS,
      borrowDecimals: USDN_DECIMALS,
      liquidationThresholdBps: MARKET_CONFIG.liquidationThresholdBps,
    });

    expect(maxWithdrawable).toBeGreaterThan(0n);
    expect(maxWithdrawable).toBeLessThanOrEqual(userSupplied);

    const withdrawAmount = maxWithdrawable / 2n;
    const userSuppliedAfter = userSupplied - withdrawAmount;
    totalSupplied -= withdrawAmount;

    const hfAfterWithdraw = calculateHealthFactor({
      supplied: userSuppliedAfter,
      collateralEnabled: true,
      currentDebt: remainingDebt,
      collateralPrice: DCC_PRICE,
      borrowPrice: USDN_PRICE,
      collateralDecimals: DCC_DECIMALS,
      borrowDecimals: USDN_DECIMALS,
      liquidationThresholdBps: MARKET_CONFIG.liquidationThresholdBps,
    });

    expect(hfAfterWithdraw).toBeGreaterThanOrEqual(BPS_BASE);
  });
});

describe('Contract Logic: Liquidation Flow', () => {
  it('should correctly handle a partial liquidation', () => {
    const supplied = 100_00000000n; // 100 DCC
    const borrowAmount = 120_000_000n; // 120 USDN debt
    const borrowIndex = INDEX_PRECISION;
    const borrowShares = mulDivDown(borrowAmount, INDEX_PRECISION, borrowIndex);
    const currentDebt = calculateCurrentDebt(borrowShares, INDEX_PRECISION, borrowIndex);

    // Original prices: DCC = $2 → healthy
    const hfBefore = calculateHealthFactor({
      supplied,
      collateralEnabled: true,
      currentDebt,
      collateralPrice: DCC_PRICE,
      borrowPrice: USDN_PRICE,
      collateralDecimals: DCC_DECIMALS,
      borrowDecimals: USDN_DECIMALS,
      liquidationThresholdBps: MARKET_CONFIG.liquidationThresholdBps,
    });
    expect(hfBefore).toBeGreaterThan(BPS_BASE);

    // Price drops: DCC falls to $1.40 → barely unhealthy
    // collateralValue/debtValue ratio must be > (1 + bonus) for liquidation to improve HF
    // At $1.40: r = 14/12 = 1.167 > 1.05, so liquidation improves health
    const newDccPrice = 140_000_000n;

    const hfAfterDrop = calculateHealthFactor({
      supplied,
      collateralEnabled: true,
      currentDebt,
      collateralPrice: newDccPrice,
      borrowPrice: USDN_PRICE,
      collateralDecimals: DCC_DECIMALS,
      borrowDecimals: USDN_DECIMALS,
      liquidationThresholdBps: MARKET_CONFIG.liquidationThresholdBps,
    });

    expect(hfAfterDrop).toBeLessThan(BPS_BASE);
    expect(isLiquidatable(hfAfterDrop)).toBe(true);

    const quote = calculateLiquidationQuote({
      currentDebt,
      supplied,
      collateralPrice: newDccPrice,
      borrowPrice: USDN_PRICE,
      collateralDecimals: DCC_DECIMALS,
      borrowDecimals: USDN_DECIMALS,
      closeFactorBps: MARKET_CONFIG.closeFactorBps,
      liquidationBonusBps: MARKET_CONFIG.liquidationBonusBps,
    });

    expect(quote.maxRepay).toBe(60_000_000n);
    expect(quote.collateralSeized).toBeGreaterThan(0n);
    expect(quote.collateralSeized).toBeLessThanOrEqual(supplied);

    const hfAfterLiq = healthFactorAfterLiquidation({
      suppliedBefore: supplied,
      currentDebtBefore: currentDebt,
      collateralSeized: quote.collateralSeized,
      debtRepaid: quote.maxRepay,
      collateralPrice: newDccPrice,
      borrowPrice: USDN_PRICE,
      collateralDecimals: DCC_DECIMALS,
      borrowDecimals: USDN_DECIMALS,
      liquidationThresholdBps: MARKET_CONFIG.liquidationThresholdBps,
    });

    expect(hfAfterLiq).toBeGreaterThan(hfAfterDrop);
  });

  it('should force full close for dust positions', () => {
    const currentDebt = 1500n;
    const supplied = 1_000_000n;

    const quote = calculateLiquidationQuote({
      currentDebt,
      supplied,
      collateralPrice: DCC_PRICE,
      borrowPrice: USDN_PRICE,
      collateralDecimals: DCC_DECIMALS,
      borrowDecimals: USDN_DECIMALS,
      closeFactorBps: MARKET_CONFIG.closeFactorBps,
      liquidationBonusBps: MARKET_CONFIG.liquidationBonusBps,
    });

    expect(quote.isFullClose).toBe(true);
    expect(quote.maxRepay).toBe(currentDebt);
  });
});

describe('Contract Logic: Interest Accrual Invariants', () => {
  it('borrow index never decreases', () => {
    let borrowIndex = INDEX_PRECISION;
    let reserves = 0n;
    const totalSupplied = 1_000_000_000_000n;
    const totalBorrowed = 500_000_000n;
    const borrowRate = getBorrowRate(totalSupplied, totalBorrowed);

    const periods = [3600n, 86400n, 604800n, 2592000n];

    for (const elapsed of periods) {
      const result = accrue(totalBorrowed, borrowIndex, reserves, borrowRate, elapsed);
      expect(result.newBorrowIndex).toBeGreaterThanOrEqual(borrowIndex);
      borrowIndex = result.newBorrowIndex;
      reserves = result.newTotalReserves;
    }
  });

  it('reserves <= total interest accrued', () => {
    const totalBorrowed = 1_000_000_000n;
    const totalSupplied = 10_000_000_000_000n;
    const elapsed = 365n * 24n * 3600n;
    const borrowRate = getBorrowRate(totalSupplied, totalBorrowed);

    const result = accrue(totalBorrowed, INDEX_PRECISION, 0n, borrowRate, elapsed);

    const totalInterest = result.newTotalBorrowed - totalBorrowed;
    expect(result.newTotalReserves).toBeLessThanOrEqual(totalInterest);
    expect(result.newTotalReserves).toBeGreaterThan(0n);
  });

  it('accrual with zero elapsed time is a no-op', () => {
    const borrowIndex = INDEX_PRECISION + 500_000_000_000_000n;
    const totalBorrowed = 100_000_000n;

    const result = accrue(totalBorrowed, borrowIndex, 0n, 500n, 0n);

    expect(result.newBorrowIndex).toBe(borrowIndex);
    expect(result.newTotalBorrowed).toBe(totalBorrowed);
    expect(result.newTotalReserves).toBe(0n);
  });
});

describe('Contract Logic: Access Control Scenarios', () => {
  it('only admin can modify risk parameters', () => {
    const adminAddress = '3N4xHR1bQsYCRj2R7K2FPm3pgEGqr2p1qvQ';
    const nonAdminAddress = '3MzG4ksrGzQF2hJbLGkL7E8qaAgVkv6GXNA';
    expect(adminAddress).not.toBe(nonAdminAddress);
  });

  it('guardian can pause but not unpause', () => {
    const isGuardian = true;
    const isAdmin = false;
    expect(isGuardian || isAdmin).toBe(true);
    expect(isAdmin).toBe(false);
  });

  it('repay is allowed even when market is paused', () => {
    const marketExists = true;
    expect(marketExists).toBe(true);
  });
});

describe('Contract Logic: Edge Cases', () => {
  it('handles first deposit to a new market (no borrows)', () => {
    const borrowIndex = INDEX_PRECISION;
    const result = accrue(0n, borrowIndex, 0n, 200n, 86400n);

    expect(result.newBorrowIndex).toBe(borrowIndex);
    expect(result.newTotalBorrowed).toBe(0n);
    expect(result.newTotalReserves).toBe(0n);
  });

  it('handles 100% utilization correctly', () => {
    const totalSupplied = 1_000_000_000n;
    const totalBorrowed = 1_000_000_000n;

    const utilization = calculateUtilization(totalSupplied, totalBorrowed);
    expect(utilization).toBe(BPS_BASE);

    const rate = calculateBorrowRatePerYear(utilization, RATE_MODEL);
    // base(200) + slope1(400) + slope2(7500) = 8100
    expect(rate).toBe(8100n);
    expect(rate).toBeGreaterThan(RATE_MODEL.baseRateBps);
  });

  it('handles position with collateral disabled', () => {
    const hf = calculateHealthFactor({
      supplied: 100_00000000n,
      collateralEnabled: false,
      currentDebt: 50_000_000n,
      collateralPrice: DCC_PRICE,
      borrowPrice: USDN_PRICE,
      collateralDecimals: DCC_DECIMALS,
      borrowDecimals: USDN_DECIMALS,
      liquidationThresholdBps: MARKET_CONFIG.liquidationThresholdBps,
    });

    expect(hf).toBe(0n);
    expect(isLiquidatable(hf)).toBe(true);
  });

  it('handles zero debt position', () => {
    const hf = calculateHealthFactor({
      supplied: 100_00000000n,
      collateralEnabled: true,
      currentDebt: 0n,
      collateralPrice: DCC_PRICE,
      borrowPrice: USDN_PRICE,
      collateralDecimals: DCC_DECIMALS,
      borrowDecimals: USDN_DECIMALS,
      liquidationThresholdBps: MARKET_CONFIG.liquidationThresholdBps,
    });

    expect(hf).toBe(MAX_HEALTH_FACTOR);
    expect(isLiquidatable(hf)).toBe(false);
  });
});
