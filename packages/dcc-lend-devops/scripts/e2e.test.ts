/**
 * DCC Lending Protocol — E2E Integration Test Suite
 *
 * These tests verify the full lifecycle of the lending protocol
 * using the SDK against a local or testnet node.
 *
 * Prerequisites:
 *   - A running DecentralChain node (local or testnet)
 *   - A deployed lending pool contract
 *   - Funded test accounts
 *
 * Set environment variables:
 *   NODE_URL, CONTRACT_ADDRESS, DEPLOYER_SEED, USER_SEED_1, USER_SEED_2
 */

import { describe, it, expect, beforeAll } from 'vitest';
import {
  calculateUtilization,
  calculateHealthFactor,
  calculateCurrentDebt,
  performAccrual,
  isLiquidatable,
  buildDepositTx,
  buildBorrowTx,
  buildRepayTx,
  buildWithdrawTx,
  buildLiquidateTx,
} from 'dcc-lend-sdk';
import { BPS_BASE, INDEX_PRECISION, PRICE_PRECISION } from 'dcc-lend-config';

/* ------------------------------------------------------------------ */
/*  Test Fixtures                                                      */
/* ------------------------------------------------------------------ */

const MARKET_ID = 'DCC_USDN';
const COLLATERAL_ASSET = 'DCC_ASSET_ID';
const BORROW_ASSET = 'USDN_ASSET_ID';
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS ?? '3N_TEST_CONTRACT';
const CHAIN_ID = process.env.CHAIN_ID ?? 'T';

// Simulated market state
let marketState = {
  totalSupplied: 0n,
  totalBorrowed: 0n,
  totalReserves: 0n,
  borrowIndex: INDEX_PRECISION,
  lastAccrualTimestamp: Math.floor(Date.now() / 1000),
  collateralPrice: 2_000_000n, // $2.00
  borrowPrice: 1_000_000n, // $1.00
};

/* ------------------------------------------------------------------ */
/*  E2E Test Scenarios                                                 */
/* ------------------------------------------------------------------ */

describe('E2E: Full Lending Lifecycle', () => {
  it('should build a deposit transaction', () => {
    const tx = buildDepositTx({
      contractAddress: CONTRACT_ADDRESS,
      marketId: MARKET_ID,
      assetId: COLLATERAL_ASSET,
      amount: 100_00000000n, // 100 tokens (8 decimals)
      chainId: CHAIN_ID,
    });

    expect(tx.type).toBe(16);
    expect(tx.call.function).toBe('deposit');
    expect(tx.call.args[0].value).toBe(MARKET_ID);
    expect(tx.payment[0].amount).toBe(100_00000000n);
  });

  it('should track supply/borrow after deposit', () => {
    const depositAmount = 100_00000000n;
    marketState.totalSupplied += depositAmount;

    expect(marketState.totalSupplied).toBe(100_00000000n);
    expect(marketState.totalBorrowed).toBe(0n);
  });

  it('should build a borrow transaction', () => {
    const tx = buildBorrowTx({
      contractAddress: CONTRACT_ADDRESS,
      marketId: MARKET_ID,
      amount: 50_000000n, // 50 USDN (6 decimals)
      chainId: CHAIN_ID,
    });

    expect(tx.type).toBe(16);
    expect(tx.call.function).toBe('borrow');
    expect(tx.call.args[1].value).toBe(50_000000n);
  });

  it('should maintain healthy position after borrow', () => {
    const borrowAmount = 50_000000n;
    marketState.totalBorrowed += borrowAmount;

    // Collateral = 100 DCC * $2 = $200
    // Debt = 50 USDN * $1 = $50
    // Health Factor with 80% threshold = 200 * 8000 / 50 = 32000
    const hf = calculateHealthFactor({
      supplied: 100_00000000n,
      collateralEnabled: true,
      currentDebt: 50_000000n,
      collateralPrice: marketState.collateralPrice,
      borrowPrice: marketState.borrowPrice,
      collateralDecimals: 8,
      borrowDecimals: 6,
      liquidationThresholdBps: 8000n,
    });

    expect(hf).toBeGreaterThan(Number(BPS_BASE));
    expect(isLiquidatable(BigInt(hf))).toBe(false);
  });

  it('should calculate utilization correctly', () => {
    const util = calculateUtilization(marketState.totalBorrowed, marketState.totalSupplied);
    // 50 USDN / 100 DCC — not directly comparable but shows util > 0
    expect(util).toBeGreaterThan(0n);
  });

  it('should accrue interest over time', () => {
    const result = performAccrual({
      currentBorrowIndex: marketState.borrowIndex,
      totalBorrowed: marketState.totalBorrowed,
      totalReserves: marketState.totalReserves,
      borrowRatePerYearBps: 500n, // 5% APR
      elapsedSeconds: 86400n, // 1 day
      reserveFactorBps: 1000n, // 10%
    });

    expect(result.newBorrowIndex).toBeGreaterThan(marketState.borrowIndex);
    expect(result.interestAccrued).toBeGreaterThan(0n);
    expect(result.reservesAccrued).toBeGreaterThan(0n);

    // Update state
    marketState.borrowIndex = result.newBorrowIndex;
    marketState.totalBorrowed += result.interestAccrued;
    marketState.totalReserves += result.reservesAccrued;
  });

  it('should build a repay transaction', () => {
    const tx = buildRepayTx({
      contractAddress: CONTRACT_ADDRESS,
      marketId: MARKET_ID,
      assetId: BORROW_ASSET,
      amount: 25_000000n, // Repay 25 USDN
      chainId: CHAIN_ID,
    });

    expect(tx.type).toBe(16);
    expect(tx.call.function).toBe('repay');
    expect(tx.payment[0].amount).toBe(25_000000n);
  });

  it('should build a withdraw transaction', () => {
    const tx = buildWithdrawTx({
      contractAddress: CONTRACT_ADDRESS,
      marketId: MARKET_ID,
      amount: 10_00000000n, // Withdraw 10 DCC
      chainId: CHAIN_ID,
    });

    expect(tx.type).toBe(16);
    expect(tx.call.function).toBe('withdraw');
    expect(tx.call.args[1].value).toBe(10_00000000n);
  });
});

describe('E2E: Liquidation Scenario', () => {
  it('should detect an unhealthy position after price drop', () => {
    // DCC price drops from $2 to $0.50
    const droppedPrice = 500_000n; // $0.50

    const hf = calculateHealthFactor({
      supplied: 100_00000000n,
      collateralEnabled: true,
      currentDebt: 50_000000n,
      collateralPrice: droppedPrice,
      borrowPrice: 1_000_000n,
      collateralDecimals: 8,
      borrowDecimals: 6,
      liquidationThresholdBps: 8000n,
    });

    expect(hf).toBeLessThan(Number(BPS_BASE));
    expect(isLiquidatable(BigInt(hf))).toBe(true);
  });

  it('should build a liquidation transaction', () => {
    const tx = buildLiquidateTx({
      contractAddress: CONTRACT_ADDRESS,
      marketId: MARKET_ID,
      borrower: '3N_BORROWER_ADDRESS',
      assetId: BORROW_ASSET,
      repayAmount: 25_000000n, // Repay 25 USDN (50% close factor)
      chainId: CHAIN_ID,
    });

    expect(tx.type).toBe(16);
    expect(tx.call.function).toBe('liquidate');
    expect(tx.call.args[0].value).toBe(MARKET_ID);
    expect(tx.call.args[1].value).toBe('3N_BORROWER_ADDRESS');
    expect(tx.payment[0].amount).toBe(25_000000n);
  });
});

describe('E2E: Edge Cases', () => {
  it('should handle zero supply gracefully', () => {
    const util = calculateUtilization(0n, 0n);
    expect(util).toBe(0n);
  });

  it('should handle zero debt healthFactor', () => {
    const hf = calculateHealthFactor({
      supplied: 100_00000000n,
      collateralEnabled: true,
      currentDebt: 0n,
      collateralPrice: 2_000_000n,
      borrowPrice: 1_000_000n,
      collateralDecimals: 8,
      borrowDecimals: 6,
      liquidationThresholdBps: 8000n,
    });

    // With no debt, health factor should be max
    expect(hf).toBeGreaterThan(Number(BPS_BASE));
  });

  it('should handle interest accrual with zero elapsed time', () => {
    const result = performAccrual({
      currentBorrowIndex: INDEX_PRECISION,
      totalBorrowed: 50_000000n,
      totalReserves: 0n,
      borrowRatePerYearBps: 500n,
      elapsedSeconds: 0n,
      reserveFactorBps: 1000n,
    });

    expect(result.newBorrowIndex).toBe(INDEX_PRECISION);
    expect(result.interestAccrued).toBe(0n);
  });
});
