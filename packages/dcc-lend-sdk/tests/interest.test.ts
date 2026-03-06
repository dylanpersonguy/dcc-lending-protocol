/**
 * DCC Lending Protocol — Interest Rate Model Tests
 *
 * Tests for utilization calculation, kinked rate model,
 * accrual mechanics, and index properties.
 */

import { describe, it, expect } from 'vitest';

import { INDEX_PRECISION, BPS_BASE, SECONDS_PER_YEAR } from 'dcc-lend-config';

import {
  calculateUtilization,
  calculateBorrowRatePerYear,
  calculateSupplyRatePerYear,
  calculateAccrualFactor,
  calculateNewBorrowIndex,
  calculateInterestAccrued,
  calculateReservesAccrued,
  performAccrual,
} from '../src/helpers/interest.js';

import type { RateModelParams } from '../src/helpers/interest.js';

// Standard rate model for tests
const MODEL: RateModelParams = {
  baseRateBps: 200n, // 2%
  slope1Bps: 1000n, // 10%
  slope2Bps: 30000n, // 300%
  kinkUtilizationBps: 8000n, // 80%
};

// ─── Utilization ───────────────────────────────────────────

describe('calculateUtilization', () => {
  it('returns 0 when nothing supplied', () => {
    expect(calculateUtilization(100n, 0n)).toBe(0n);
  });

  it('returns 0 when nothing borrowed', () => {
    expect(calculateUtilization(0n, 1000n)).toBe(0n);
  });

  it('50% utilization', () => {
    expect(calculateUtilization(500n, 1000n)).toBe(5000n);
  });

  it('100% utilization', () => {
    expect(calculateUtilization(1000n, 1000n)).toBe(10000n);
  });

  it('rounds down', () => {
    // 1/3 = 0.3333... = 3333.33 bps → 3333
    expect(calculateUtilization(1n, 3n)).toBe(3333n);
  });

  it('near-zero utilization', () => {
    expect(calculateUtilization(1n, 1_000_000_000n)).toBe(0n);
  });

  it('throws on negative inputs', () => {
    expect(() => calculateUtilization(-1n, 100n)).toThrow('negative');
  });
});

// ─── Borrow Rate ───────────────────────────────────────────

describe('calculateBorrowRatePerYear', () => {
  it('0% utilization → base rate', () => {
    expect(calculateBorrowRatePerYear(0n, MODEL)).toBe(200n);
  });

  it('at kink (80%) → base + slope1', () => {
    // At kink: baseRate + (kink * slope1 / kink) = baseRate + slope1
    expect(calculateBorrowRatePerYear(8000n, MODEL)).toBe(200n + 1000n);
  });

  it('half of kink (40%) → base + slope1/2', () => {
    // utilization = 4000, kink = 8000
    // variableRate = 4000 * 1000 / 8000 = 500
    expect(calculateBorrowRatePerYear(4000n, MODEL)).toBe(200n + 500n);
  });

  it('above kink — steep increase', () => {
    // utilization = 9000 (90%), kink = 8000
    // excess = 9000 - 8000 = 1000
    // maxExcess = 10000 - 8000 = 2000
    // excessRate = 1000 * 30000 / 2000 = 15000
    // total = 200 + 1000 + 15000 = 16200
    expect(calculateBorrowRatePerYear(9000n, MODEL)).toBe(16200n);
  });

  it('100% utilization → max rate', () => {
    // excess = 10000 - 8000 = 2000
    // maxExcess = 10000 - 8000 = 2000
    // excessRate = 2000 * 30000 / 2000 = 30000
    // total = 200 + 1000 + 30000 = 31200
    expect(calculateBorrowRatePerYear(10000n, MODEL)).toBe(31200n);
  });

  it('rate increases monotonically with utilization', () => {
    let prevRate = 0n;
    for (let u = 0n; u <= 10000n; u += 100n) {
      const rate = calculateBorrowRatePerYear(u, MODEL);
      expect(rate).toBeGreaterThanOrEqual(prevRate);
      prevRate = rate;
    }
  });

  it('throws on negative utilization', () => {
    expect(() => calculateBorrowRatePerYear(-1n, MODEL)).toThrow('negative');
  });
});

// ─── Supply Rate ───────────────────────────────────────────

describe('calculateSupplyRatePerYear', () => {
  it('0 borrow rate → 0 supply rate', () => {
    expect(calculateSupplyRatePerYear(0n, 5000n, 1000n)).toBe(0n);
  });

  it('0 utilization → 0 supply rate', () => {
    expect(calculateSupplyRatePerYear(1000n, 0n, 1000n)).toBe(0n);
  });

  it('supply rate < borrow rate always', () => {
    for (let u = 100n; u <= 10000n; u += 500n) {
      const borrowRate = calculateBorrowRatePerYear(u, MODEL);
      const supplyRate = calculateSupplyRatePerYear(borrowRate, u, 1000n);
      expect(supplyRate).toBeLessThanOrEqual(borrowRate);
    }
  });

  it('100% reserve factor → 0 supply rate', () => {
    expect(calculateSupplyRatePerYear(1000n, 5000n, 10000n)).toBe(0n);
  });

  it('0% reserve factor → max supply rate', () => {
    // supplyRate = borrowRate * utilization * 1 / BPS_BASE
    // = 1000 * 5000 / 10000 = 500
    expect(calculateSupplyRatePerYear(1000n, 5000n, 0n)).toBe(500n);
  });
});

// ─── Accrual Factor ────────────────────────────────────────

describe('calculateAccrualFactor', () => {
  it('0 elapsed → 1.0 (INDEX_PRECISION)', () => {
    expect(calculateAccrualFactor(1000n, 0n)).toBe(INDEX_PRECISION);
  });

  it('factor > INDEX_PRECISION for non-zero rate and time', () => {
    const factor = calculateAccrualFactor(1000n, 86400n);
    expect(factor).toBeGreaterThan(INDEX_PRECISION);
  });

  it('factor increases with elapsed time', () => {
    const f1 = calculateAccrualFactor(1000n, 100n);
    const f2 = calculateAccrualFactor(1000n, 200n);
    expect(f2).toBeGreaterThan(f1);
  });

  it('factor increases with rate', () => {
    const f1 = calculateAccrualFactor(500n, 86400n);
    const f2 = calculateAccrualFactor(1000n, 86400n);
    expect(f2).toBeGreaterThan(f1);
  });

  it('1 year at 10% → ~1.10 (INDEX_PRECISION * 1.1)', () => {
    const factor = calculateAccrualFactor(1000n, SECONDS_PER_YEAR);
    // 10% = 1000 bps, 1 year
    // Expected: INDEX_PRECISION + INDEX_PRECISION * 1000 / 10000
    //         = INDEX_PRECISION * 1.1
    const expected = INDEX_PRECISION + INDEX_PRECISION / 10n;
    // Allow 1 unit rounding tolerance
    expect(factor).toBeGreaterThanOrEqual(expected);
    expect(factor).toBeLessThanOrEqual(expected + 1n);
  });

  it('throws on negative elapsed', () => {
    expect(() => calculateAccrualFactor(1000n, -1n)).toThrow('negative elapsed');
  });
});

// ─── Borrow Index ──────────────────────────────────────────

describe('calculateNewBorrowIndex', () => {
  it('monotonically increases', () => {
    const factor = calculateAccrualFactor(1000n, 86400n);
    const newIndex = calculateNewBorrowIndex(INDEX_PRECISION, factor);
    expect(newIndex).toBeGreaterThan(INDEX_PRECISION);
  });

  it('stays same with 0 elapsed (factor = INDEX_PRECISION)', () => {
    const newIndex = calculateNewBorrowIndex(INDEX_PRECISION, INDEX_PRECISION);
    expect(newIndex).toBe(INDEX_PRECISION);
  });

  it('throws if current index is below initial', () => {
    expect(() => calculateNewBorrowIndex(INDEX_PRECISION - 1n, INDEX_PRECISION)).toThrow(
      'index below initial',
    );
  });

  it('throws if factor is below 1.0', () => {
    expect(() =>
      calculateNewBorrowIndex(INDEX_PRECISION, INDEX_PRECISION - 1n),
    ).toThrow('accrual factor below 1.0');
  });
});

// ─── Interest Accrued ──────────────────────────────────────

describe('calculateInterestAccrued', () => {
  it('0 borrows → 0 interest', () => {
    const factor = calculateAccrualFactor(1000n, 86400n);
    expect(calculateInterestAccrued(0n, factor)).toBe(0n);
  });

  it('rounds up (interest never understated)', () => {
    // Small amount with small factor delta should round up to at least 1
    const factor = INDEX_PRECISION + 1n; // minimal factor increase
    const interest = calculateInterestAccrued(2n, factor);
    expect(interest).toBeGreaterThanOrEqual(1n);
  });

  it('proportional to borrows', () => {
    const factor = calculateAccrualFactor(1000n, 86400n);
    const i1 = calculateInterestAccrued(1000n, factor);
    const i2 = calculateInterestAccrued(2000n, factor);
    // i2 should be approximately 2 * i1 (might differ by rounding)
    expect(i2).toBeGreaterThanOrEqual(i1 * 2n - 1n);
    expect(i2).toBeLessThanOrEqual(i1 * 2n + 1n);
  });
});

// ─── Reserves Accrued ──────────────────────────────────────

describe('calculateReservesAccrued', () => {
  it('0 interest → 0 reserves', () => {
    expect(calculateReservesAccrued(0n, 1000n)).toBe(0n);
  });

  it('rounds down (conservative for reserves)', () => {
    // 3 * 3333 / 10000 = 0.9999 → 0
    expect(calculateReservesAccrued(3n, 3333n)).toBe(0n);
  });

  it('reserves < interest always', () => {
    for (let interest = 1n; interest <= 100n; interest++) {
      const reserves = calculateReservesAccrued(interest, 5000n); // 50%
      expect(reserves).toBeLessThanOrEqual(interest);
    }
  });
});

// ─── Full Accrual ──────────────────────────────────────────

describe('performAccrual', () => {
  it('no-op when no time elapsed', () => {
    const result = performAccrual({
      currentBorrowIndex: INDEX_PRECISION,
      totalBorrowed: 1_000_000n,
      totalReserves: 0n,
      borrowRatePerYearBps: 1000n,
      elapsedSeconds: 0n,
      reserveFactorBps: 1000n,
    });

    expect(result.newBorrowIndex).toBe(INDEX_PRECISION);
    expect(result.interestAccrued).toBe(0n);
    expect(result.reservesAccrued).toBe(0n);
    expect(result.newTotalBorrowed).toBe(1_000_000n);
  });

  it('no-op when no borrows', () => {
    const result = performAccrual({
      currentBorrowIndex: INDEX_PRECISION,
      totalBorrowed: 0n,
      totalReserves: 100n,
      borrowRatePerYearBps: 1000n,
      elapsedSeconds: 86400n,
      reserveFactorBps: 1000n,
    });

    expect(result.interestAccrued).toBe(0n);
    expect(result.newTotalReserves).toBe(100n);
  });

  it('accrues interest correctly over 1 day', () => {
    const borrowed = 1_000_000_000n; // 1000 USDN (6 decimals)
    const result = performAccrual({
      currentBorrowIndex: INDEX_PRECISION,
      totalBorrowed: borrowed,
      totalReserves: 0n,
      borrowRatePerYearBps: 1000n, // 10%
      elapsedSeconds: 86400n, // 1 day
      reserveFactorBps: 1000n, // 10%
    });

    // Daily interest at 10% annual on 1000 = ~0.274 USDN
    // 1000 * 0.10 / 365 ≈ 0.2739726 USDN = 273972 smallest units (6 decimals)
    expect(result.interestAccrued).toBeGreaterThan(273_000n);
    expect(result.interestAccrued).toBeLessThan(275_000n);

    // Index increases
    expect(result.newBorrowIndex).toBeGreaterThan(INDEX_PRECISION);

    // Reserves are a fraction of interest
    expect(result.reservesAccrued).toBeGreaterThan(0n);
    expect(result.reservesAccrued).toBeLessThan(result.interestAccrued);

    // New total borrowed = old + interest
    expect(result.newTotalBorrowed).toBe(borrowed + result.interestAccrued);
  });

  it('reserves + supplier earnings = total interest', () => {
    const result = performAccrual({
      currentBorrowIndex: INDEX_PRECISION,
      totalBorrowed: 1_000_000_000n,
      totalReserves: 0n,
      borrowRatePerYearBps: 1000n,
      elapsedSeconds: 86400n * 30n, // 30 days
      reserveFactorBps: 2000n, // 20%
    });

    // Reserves should be roughly 20% of interest (with rounding)
    const expectedReserves = result.interestAccrued / 5n; // 20%
    expect(result.reservesAccrued).toBeGreaterThanOrEqual(expectedReserves - 1n);
    expect(result.reservesAccrued).toBeLessThanOrEqual(expectedReserves + 1n);
  });
});
