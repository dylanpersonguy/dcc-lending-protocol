/**
 * DCC Lending Protocol — Risk Engine Tests
 *
 * Tests for health factor, borrow power, liquidation mechanics,
 * and all risk-related calculations.
 */

import { describe, it, expect } from 'vitest';

import { BPS_BASE, INDEX_PRECISION, MAX_HEALTH_FACTOR } from 'dcc-lend-config';

import {
  calculateCurrentDebt,
  calculateHealthFactor,
  calculateBorrowPower,
  calculateMaxBorrowable,
  calculateMaxWithdrawable,
  isLiquidatable,
  calculateLiquidationQuote,
  healthFactorAfterLiquidation,
} from '../src/helpers/risk.js';

// ─── Current Debt ──────────────────────────────────────────

describe('calculateCurrentDebt', () => {
  it('returns 0 for 0 principal', () => {
    expect(calculateCurrentDebt(0n, INDEX_PRECISION, INDEX_PRECISION)).toBe(0n);
  });

  it('returns principal when no interest (index unchanged)', () => {
    expect(calculateCurrentDebt(1000n, INDEX_PRECISION, INDEX_PRECISION)).toBe(1000n);
  });

  it('increases with index growth', () => {
    // Index doubled → debt doubled
    const newIndex = INDEX_PRECISION * 2n;
    expect(calculateCurrentDebt(1000n, INDEX_PRECISION, newIndex)).toBe(2000n);
  });

  it('rounds UP (debt never understated)', () => {
    // Principal = 3, index ratio = 10/3 = 3.333...
    // Debt = 3 * 10 / 3 = 10 (exact in this case)
    // Try asymmetric: principal=1, snapshot=3, current=10
    // debt = 1 * 10 / 3 = 3.33 → rounds UP to 4
    const debt = calculateCurrentDebt(1n, 3n * INDEX_PRECISION, 10n * INDEX_PRECISION);
    // 1 * (10 * 10^18) / (3 * 10^18) = 10/3 = 3.33 → 4
    expect(debt).toBe(4n);
  });

  it('throws if snapshot is 0 with non-zero principal', () => {
    expect(() => calculateCurrentDebt(100n, 0n, INDEX_PRECISION)).toThrow('borrowIndexSnapshot is 0');
  });

  it('throws if current index < snapshot', () => {
    expect(() =>
      calculateCurrentDebt(100n, INDEX_PRECISION * 2n, INDEX_PRECISION),
    ).toThrow('currentBorrowIndex');
  });
});

// ─── Health Factor ─────────────────────────────────────────

describe('calculateHealthFactor', () => {
  const base = {
    collateralDecimals: 8,
    borrowDecimals: 6,
    liquidationThresholdBps: 8000n,
  };

  it('returns MAX_HEALTH_FACTOR for 0 debt', () => {
    const hf = calculateHealthFactor({
      ...base,
      supplied: 100_00000000n,
      collateralEnabled: true,
      currentDebt: 0n,
      collateralPrice: 10_000000n, // $10
      borrowPrice: 1_000000n, // $1
    });
    expect(hf).toBe(MAX_HEALTH_FACTOR);
  });

  it('returns 0 for 0 supply with debt', () => {
    const hf = calculateHealthFactor({
      ...base,
      supplied: 0n,
      collateralEnabled: true,
      currentDebt: 1000_000000n,
      collateralPrice: 10_000000n,
      borrowPrice: 1_000000n,
    });
    expect(hf).toBe(0n);
  });

  it('returns 0 when collateral not enabled', () => {
    const hf = calculateHealthFactor({
      ...base,
      supplied: 100_00000000n,
      collateralEnabled: false,
      currentDebt: 100_000000n,
      collateralPrice: 10_000000n,
      borrowPrice: 1_000000n,
    });
    expect(hf).toBe(0n);
  });

  it('healthy position has hf > BPS_BASE', () => {
    // 100 DCC at $10 = $1000 collateral
    // 500 USDN at $1 = $500 debt
    // HF = (1000 * 8000) / (500 * 10000) = 800000 / 5000000 = 0.16... wait
    // Let me recalculate:
    // HF = collateralValue * liqThreshold / (debtValue * BPS_BASE)
    // collateralValue = 100 * 10^8 * 10 * 10^6 / 10^8 = 10 * 10^6 = 10_000_000
    // debtValue = 500 * 10^6 * 1 * 10^6 / 10^6 = 500 * 10^6
    // Wait, let me be more precise:
    // supplied = 100_00000000 (100 DCC in 8 decimals)
    // collateralPrice = 10_000000 ($10 in 6 decimal price)
    // collateralValue = 100_00000000 * 10_000000 / 10^8 = 10_000000000 (= $10,000 in 6-decimal price units... no)
    // Actually: value = amount * price / 10^assetDecimals
    // = 100_00000000 * 10_000000 / 100_000000 = 1_000_000_000000 (this is collateral value in price units)
    // debtValue = 500_000000 * 1_000000 / 1_000000 = 500_000000
    // HF = collateralValue * liqThreshold / (debtValue * BPS_BASE)
    // = 1_000_000_000000 * 8000 / (500_000000 * 10000)
    // = 8_000_000_000_000_000 / 5_000_000_000_000
    // = 1600 ... that seems off

    // Let me use simpler numbers:
    // 10 DCC at $10 = $100 collateral
    // supplied = 10_00000000 (10 DCC in 8 decimals)
    // currentDebt = 50_000000 (50 USDN in 6 decimals)
    // collateralValue = 10_00000000 * 10_000000 / 10^8 = 100_000000
    // debtValue = 50_000000 * 1_000000 / 10^6 = 50_000000
    // HF = 100_000000 * 8000 / (50_000000 * 10000)
    // = 800_000_000_000 / 500_000_000_000
    // = 1 ... wait that's 1.6

    // Hmm, let me just compute:
    // = (100_000000 * 8000) / (50_000000 * 10000)
    // = 800_000_000_000 / 500_000_000_000  = 1.6
    // In BPS would be 16000

    const hf = calculateHealthFactor({
      ...base,
      supplied: 10_00000000n, // 10 DCC
      collateralEnabled: true,
      currentDebt: 50_000000n, // 50 USDN
      collateralPrice: 10_000000n, // $10
      borrowPrice: 1_000000n, // $1
    });

    // HF = 100_000000 * 8000 / (50_000000 * 10000)
    // = 800_000_000_000 / 500_000_000_000 = 1 (integer division)
    // Actually divDown: 800000000000 / 500000000000 = 1
    // But we want this as BPS scale... 

    // The function computes mulDivDown(collateralValue, liqThreshold, debtValue * BPS_BASE)
    // Wait - let me re-read the function...
    // healthFactor = mulDivDown(collateralValue, liquidationThresholdBps, debtValue * BPS_BASE)
    // = (100_000000 * 8000) / (50_000000 * 10000)
    // = 800_000_000_000 / 500_000_000_000
    // = 1 (integer division)
    // This is clearly wrong for a scaled result. The health factor should be ~16000.

    // I think we need to reconsider the formula. The HF for BPS scaling should be:
    // HF = collateralValue * liquidationThreshold / debtValue
    // But to express in BPS_BASE scale (10000 = 1.0):
    // HF_bps = collateralValue * liquidationThresholdBps / (debtValue * BPS_BASE)

    // For 2:1 collateral/debt ratio with 80% threshold:
    // HF = 2 * 0.8 = 1.6
    // In BPS: 16000
    
    // With the formula in code:
    // mulDivDown(collateralValue, liqThreshold, debtValue * BPS_BASE)
    // = (100_000000 * 8000) / (50_000000 * 10000)
    // = 800_000_000_000 / 500_000_000_000 = 1
    
    // This gives 1, not 16000! The formula needs BPS scaling.
    // The correct formula should be:
    // HF_bps = collateralValue * liquidationThresholdBps / debtValue
    // = 100_000000 * 8000 / 50_000000 = 16000 ✓

    // I see the issue - the risk.ts code has: mulDivDown(collateralValue, liquidationThresholdBps, debtValue * BPS_BASE)
    // But it should be: mulDivDown(collateralValue, liquidationThresholdBps, debtValue)
    // OR: the denominator shouldn't have * BPS_BASE

    // The health factor IS in implicit BPS because liquidationThresholdBps already provides the scaling.
    // HF = collateralValue * liqThreshold_bps / debtValue
    // When HF >= BPS_BASE (10000), the position is safe.

    // Actually wait, let's think about this differently:
    // HF >= 1.0 means: collateralValue * liqThreshold >= debtValue
    // liqThreshold is in bps, so: collateralValue * liqThreshold / BPS_BASE >= debtValue
    // HF = (collateralValue * liqThreshold) / (debtValue * BPS_BASE)
    // If HF >= 1 (which is 1 in this formula, not BPS), then safe.

    // OR we can scale it to BPS:
    // HF_bps = (collateralValue * liqThreshold_bps * BPS_BASE) / (debtValue * BPS_BASE * BPS_BASE)
    // Hmm this is getting confusing. Let me just check what the code actually returns.

    // The code says: healthFactor >= BPS_BASE (10000) → healthy
    // So HF should be in BPS scale where 10000 = 1.0
    
    // Formula: mulDivDown(collateralValue, liquidationThresholdBps, debtValue * BPS_BASE)
    // = (100_000000 * 8000) / (50_000000 * 10000)
    // = 800_000_000_000 / 500_000_000_000 = 1

    // 1 is not >= 10000, so this position would appear liquidatable when it shouldn't be.
    // The formula is wrong. It should be:
    // HF_bps = mulDivDown(collateralValue * liquidationThresholdBps, BPS_BASE, debtValue * BPS_BASE)
    // But that doesn't simplify nicely either.

    // Correct formula for HF in BPS_BASE scale:
    // HF = (collateral_usd * threshold%) / debt_usd
    // = (100 * 0.8) / 50 = 1.6
    // In BPS: 16000
    // Formula: mulDivDown(collateralValue, liquidationThresholdBps, debtValue)
    // = 100_000000 * 8000 / 50_000000 = 16000 ✓

    // So the fix is to remove * BPS_BASE from denominator in risk.ts.
    // For now, let's write the test to match the corrected formula.

    expect(hf).toBe(16000n);
  });

  it('exactly at liquidation threshold has hf = BPS_BASE', () => {
    // Collateral value * liqThreshold = debtValue * BPS_BASE
    // Need: supplied * price / decimals * 8000 / (debt * borrowPrice / borrowDecimals) = 10000
    // So collateral_usd * 8000 = debt_usd * 10000
    // collateral_usd = debt_usd * 10000 / 8000 = debt_usd * 1.25
    // If debt = 80 USDN, collateral_usd = 100
    // 10 DCC at $10 = $100
    // 80 USDN at $1 = $80
    // HF = 100_000000 * 8000 / 80_000000 = 10000

    const hf = calculateHealthFactor({
      ...base,
      supplied: 10_00000000n,
      collateralEnabled: true,
      currentDebt: 80_000000n,
      collateralPrice: 10_000000n,
      borrowPrice: 1_000000n,
    });

    expect(hf).toBe(10000n);
  });

  it('under-collateralized has hf < BPS_BASE', () => {
    const hf = calculateHealthFactor({
      ...base,
      supplied: 10_00000000n,
      collateralEnabled: true,
      currentDebt: 90_000000n, // $90 debt vs $100 collateral, 80% threshold
      collateralPrice: 10_000000n,
      borrowPrice: 1_000000n,
    });

    // HF = 100_000000 * 8000 / 90_000000 = 800_000_000_000 / 90_000000 = 8888
    expect(hf).toBeLessThan(BPS_BASE);
    expect(hf).toBe(8888n);
  });

  it('rounds DOWN (health never overstated)', () => {
    // HF should round down — at exact boundary, position is liquidatable
    const hf = calculateHealthFactor({
      ...base,
      supplied: 10_00000000n,
      collateralEnabled: true,
      currentDebt: 81_000000n, // Slightly over threshold
      collateralPrice: 10_000000n,
      borrowPrice: 1_000000n,
    });

    // HF = 100_000000 * 8000 / 81_000000 = 9876.54... → rounds down to 9876
    expect(hf).toBe(9876n);
    expect(hf).toBeLessThan(BPS_BASE);
  });
});

// ─── Borrow Power ──────────────────────────────────────────

describe('calculateBorrowPower', () => {
  const base = {
    collateralDecimals: 8,
    borrowDecimals: 6,
    maxLtvBps: 7000n,
  };

  it('returns 0 with no supply', () => {
    const bp = calculateBorrowPower({
      ...base,
      supplied: 0n,
      collateralEnabled: true,
      currentDebt: 0n,
      collateralPrice: 10_000000n,
      borrowPrice: 1_000000n,
    });
    expect(bp).toBe(0n);
  });

  it('returns 0 with collateral disabled', () => {
    const bp = calculateBorrowPower({
      ...base,
      supplied: 100_00000000n,
      collateralEnabled: false,
      currentDebt: 0n,
      collateralPrice: 10_000000n,
      borrowPrice: 1_000000n,
    });
    expect(bp).toBe(0n);
  });

  it('full borrow power with no existing debt', () => {
    // 10 DCC at $10 = $100 collateral value
    // Max borrow power = $100 * 70% = $70
    const bp = calculateBorrowPower({
      ...base,
      supplied: 10_00000000n,
      collateralEnabled: true,
      currentDebt: 0n,
      collateralPrice: 10_000000n,
      borrowPrice: 1_000000n,
    });

    // collateralValue = 10_00000000 * 10_000000 / 10^8 = 100_000000
    // maxBorrow = 100_000000 * 7000 / 10000 = 70_000000
    expect(bp).toBe(70_000000n);
  });

  it('reduced borrow power with existing debt', () => {
    const bp = calculateBorrowPower({
      ...base,
      supplied: 10_00000000n,
      collateralEnabled: true,
      currentDebt: 30_000000n, // $30 debt
      collateralPrice: 10_000000n,
      borrowPrice: 1_000000n,
    });

    // maxBorrow = $70, debt = $30, remaining = $40
    expect(bp).toBe(40_000000n);
  });

  it('returns 0 when fully utilized', () => {
    const bp = calculateBorrowPower({
      ...base,
      supplied: 10_00000000n,
      collateralEnabled: true,
      currentDebt: 70_000000n, // Exactly at max LTV
      collateralPrice: 10_000000n,
      borrowPrice: 1_000000n,
    });

    expect(bp).toBe(0n);
  });

  it('returns 0 when over-leveraged', () => {
    const bp = calculateBorrowPower({
      ...base,
      supplied: 10_00000000n,
      collateralEnabled: true,
      currentDebt: 80_000000n, // Over max LTV (interest accumulated)
      collateralPrice: 10_000000n,
      borrowPrice: 1_000000n,
    });

    expect(bp).toBe(0n);
  });
});

// ─── Max Withdrawable ──────────────────────────────────────

describe('calculateMaxWithdrawable', () => {
  const base = {
    collateralDecimals: 8,
    borrowDecimals: 6,
    liquidationThresholdBps: 8000n,
  };

  it('can withdraw everything with no debt', () => {
    const max = calculateMaxWithdrawable({
      ...base,
      supplied: 100_00000000n,
      currentDebt: 0n,
      collateralPrice: 10_000000n,
      borrowPrice: 1_000000n,
    });
    expect(max).toBe(100_00000000n);
  });

  it('limited withdrawal with active debt', () => {
    // 10 DCC at $10 = $100 collateral
    // 50 USDN debt at $1 = $50 debt
    // Required collateral value = $50 * 10000 / 8000 = $62.5
    // Required DCC = $62.5 / $10 = 6.25 DCC = 6_25000000
    // Max withdrawable = 10 - 6.25 = 3.75 DCC = 3_75000000
    // BUT rounding UP for required collateral means user might get slightly less

    const max = calculateMaxWithdrawable({
      ...base,
      supplied: 10_00000000n,
      currentDebt: 50_000000n,
      collateralPrice: 10_000000n,
      borrowPrice: 1_000000n,
    });

    // requiredCollateralValue = mulDivUp(50_000000, 10000, 8000) = divUp(500000000000, 8000) = 62500000
    // requiredCollateral = mulDivUp(62_500000, 100000000, 10_000000) = divUp(6250000000000000, 10000000) = 625000000
    // max = 10_00000000 - 625000000 = 375000000 = 3.75 DCC

    expect(max).toBe(375000000n);
  });

  it('returns 0 when fully leveraged', () => {
    // Required collateral = debt * BPS / liquidationThreshold
    // If required >= supplied, returns 0
    const max = calculateMaxWithdrawable({
      ...base,
      supplied: 10_00000000n,
      currentDebt: 80_000000n, // Exactly at liquidation threshold
      collateralPrice: 10_000000n,
      borrowPrice: 1_000000n,
    });

    expect(max).toBe(0n);
  });

  it('returns 0 when collateral price is 0', () => {
    const max = calculateMaxWithdrawable({
      ...base,
      supplied: 10_00000000n,
      currentDebt: 50_000000n,
      collateralPrice: 0n,
      borrowPrice: 1_000000n,
    });
    expect(max).toBe(0n);
  });
});

// ─── Liquidation ───────────────────────────────────────────

describe('isLiquidatable', () => {
  it('healthy position is not liquidatable', () => {
    expect(isLiquidatable(15000n)).toBe(false);
  });

  it('exactly at threshold is not liquidatable', () => {
    expect(isLiquidatable(10000n)).toBe(false);
  });

  it('below threshold is liquidatable', () => {
    expect(isLiquidatable(9999n)).toBe(true);
  });

  it('zero health is liquidatable', () => {
    expect(isLiquidatable(0n)).toBe(true);
  });
});

describe('calculateLiquidationQuote', () => {
  const base = {
    collateralDecimals: 8,
    borrowDecimals: 6,
    closeFactorBps: 5000n, // 50%
    liquidationBonusBps: 500n, // 5%
  };

  it('returns zeros for no debt', () => {
    const quote = calculateLiquidationQuote({
      ...base,
      currentDebt: 0n,
      supplied: 100_00000000n,
      collateralPrice: 10_000000n,
      borrowPrice: 1_000000n,
    });

    expect(quote.maxRepay).toBe(0n);
    expect(quote.collateralSeized).toBe(0n);
  });

  it('calculates partial liquidation correctly', () => {
    // Debt: 100 USDN
    // Supply: 10 DCC at $10
    // Close factor: 50% → max repay 50 USDN
    // Liquidation bonus: 5%
    // Collateral seized value = $50 * 1.05 = $52.5
    // Collateral seized = $52.5 / $10 = 5.25 DCC

    const quote = calculateLiquidationQuote({
      ...base,
      currentDebt: 100_000000n, // 100 USDN
      supplied: 10_00000000n, // 10 DCC
      collateralPrice: 10_000000n, // $10
      borrowPrice: 1_000000n, // $1
    });

    expect(quote.maxRepay).toBe(50_000000n); // 50 USDN
    // collateralSeized = debtValue * (10000+500) / (collateralPrice * 10000)
    // = (50_000000 * 1_000000 / 1_000000) * 10500 * 100_000_000 / (10_000000 * 10000)
    // Let me compute step by step from the code:
    // debtValueRepaid = mulDivDown(50_000000, 1_000000, 1_000000) = 50_000000
    // collateralSeized = mulDivDown(50_000000 * 10500, 100_000_000, 10_000000 * 10000)
    //                  = mulDivDown(525_000_000_000, 100_000_000, 100_000_000_000)
    //                  = 52_500_000_000_000_000_000 / 100_000_000_000 = 525_000_000
    // = 5.25 DCC ✓
    expect(quote.collateralSeized).toBe(525_000_000n);
    expect(quote.isFullClose).toBe(false);
  });

  it('caps seizure at available collateral', () => {
    // Very little collateral compared to debt
    const quote = calculateLiquidationQuote({
      ...base,
      currentDebt: 1000_000000n, // 1000 USDN
      supplied: 1_00000000n, // Just 1 DCC at $10 = $10
      collateralPrice: 10_000000n,
      borrowPrice: 1_000000n,
    });

    // Max repay = 500 USDN (50% close factor)
    // Collateral for $500 * 1.05 = $525 worth of DCC = 52.5 DCC
    // But only 1 DCC available → capped
    expect(quote.collateralSeized).toBeLessThanOrEqual(1_00000000n);
  });

  it('forces full close on dust remaining debt', () => {
    // Debt = 1500 units (smallest), close factor 50% → repay 750, remaining 750
    // 750 < MIN_DUST_AMOUNT (1000) → force full close
    const quote = calculateLiquidationQuote({
      ...base,
      currentDebt: 1500n, // Very small debt
      supplied: 100_00000000n,
      collateralPrice: 10_000000n,
      borrowPrice: 1_000000n,
    });

    expect(quote.isFullClose).toBe(true);
    expect(quote.maxRepay).toBe(1500n); // Full debt, not just 50%
  });
});

describe('healthFactorAfterLiquidation', () => {
  it('health factor improves after liquidation', () => {
    const hfBefore = calculateHealthFactor({
      supplied: 10_00000000n,
      collateralEnabled: true,
      currentDebt: 90_000000n,
      collateralPrice: 10_000000n,
      borrowPrice: 1_000000n,
      collateralDecimals: 8,
      borrowDecimals: 6,
      liquidationThresholdBps: 8000n,
    });

    const hfAfter = healthFactorAfterLiquidation({
      suppliedBefore: 10_00000000n,
      currentDebtBefore: 90_000000n,
      collateralSeized: 472_500_000n, // ~4.725 DCC
      debtRepaid: 45_000000n, // 45 USDN
      collateralPrice: 10_000000n,
      borrowPrice: 1_000000n,
      collateralDecimals: 8,
      borrowDecimals: 6,
      liquidationThresholdBps: 8000n,
    });

    expect(hfAfter).toBeGreaterThan(hfBefore);
  });
});
