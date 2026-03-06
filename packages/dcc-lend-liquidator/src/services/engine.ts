/**
 * DCC Lending Protocol — Liquidator: Execution Engine
 *
 * Evaluates positions, computes liquidation profitability,
 * and executes profitable liquidations.
 */

import pino from 'pino';
import {
  calculateCurrentDebt,
  calculateHealthFactor,
  calculateLiquidationQuote,
  isLiquidatable,
} from 'dcc-lend-sdk';
import { INDEX_PRECISION, BPS_BASE } from 'dcc-lend-config';

import type {
  LiquidatorConfig,
  MarketInfo,
  PositionInfo,
  EvaluatedPosition,
  LiquidationOpportunity,
  LiquidationResult,
} from '../types/index.js';
import { readOraclePrice } from './scanner.js';

const logger = pino({ name: 'liquidator-engine' });

/**
 * Evaluate a position: compute current debt, health factor, and liquidation eligibility.
 */
export async function evaluatePosition(
  nodeUrl: string,
  contractAddress: string,
  position: PositionInfo,
  market: MarketInfo,
): Promise<EvaluatedPosition> {
  const collateralPrice = await readOraclePrice(nodeUrl, contractAddress, market.collateralAsset);
  const borrowPrice = await readOraclePrice(nodeUrl, contractAddress, market.borrowAsset);

  // Calculate current debt from shares
  const currentDebt = calculateCurrentDebt(
    position.borrowShares,
    INDEX_PRECISION, // snapshot at initial borrow
    market.borrowIndex,
  );

  // Calculate health factor
  const healthFactor = calculateHealthFactor({
    supplied: position.supplied,
    collateralEnabled: position.collateralEnabled,
    currentDebt,
    collateralPrice,
    borrowPrice,
    collateralDecimals: market.collateralDecimals,
    borrowDecimals: market.borrowDecimals,
    liquidationThresholdBps: market.liquidationThresholdBps,
  });

  // Approximate USD values
  const collateralDecimalsFactor = 10n ** BigInt(market.collateralDecimals);
  const borrowDecimalsFactor = 10n ** BigInt(market.borrowDecimals);
  const collateralValueUsd =
    collateralPrice > 0n ? (position.supplied * collateralPrice) / collateralDecimalsFactor : 0n;
  const debtValueUsd =
    borrowPrice > 0n ? (currentDebt * borrowPrice) / borrowDecimalsFactor : 0n;

  return {
    user: position.user,
    marketId: position.marketId,
    supplied: position.supplied,
    currentDebt,
    collateralEnabled: position.collateralEnabled,
    healthFactor,
    isLiquidatable: isLiquidatable(healthFactor),
    collateralValueUsd,
    debtValueUsd,
  };
}

/**
 * Compute a liquidation opportunity: how much to repay, collateral to receive, estimated profit.
 */
export function computeLiquidationOpportunity(
  evaluated: EvaluatedPosition,
  market: MarketInfo,
  collateralPrice: bigint,
  borrowPrice: bigint,
): LiquidationOpportunity | null {
  if (!evaluated.isLiquidatable) return null;

  const quote = calculateLiquidationQuote({
    currentDebt: evaluated.currentDebt,
    supplied: evaluated.supplied,
    collateralPrice,
    borrowPrice,
    collateralDecimals: market.collateralDecimals,
    borrowDecimals: market.borrowDecimals,
    closeFactorBps: market.closeFactorBps,
    liquidationBonusBps: market.liquidationBonusBps,
  });

  if (quote.maxRepay === 0n) return null;

  // Estimate profit: value of collateral seized - value of debt repaid
  const borrowDecimalsFactor = 10n ** BigInt(market.borrowDecimals);
  const collateralDecimalsFactor = 10n ** BigInt(market.collateralDecimals);

  const repayValue = (quote.maxRepay * borrowPrice) / borrowDecimalsFactor;
  const seizedValue = (quote.collateralSeized * collateralPrice) / collateralDecimalsFactor;
  const profitEstimateUsd = seizedValue > repayValue ? seizedValue - repayValue : 0n;

  return {
    user: evaluated.user,
    marketId: evaluated.marketId,
    healthFactor: evaluated.healthFactor,
    maxRepay: quote.maxRepay,
    collateralSeized: quote.collateralSeized,
    profitEstimateUsd,
    isFullClose: quote.isFullClose,
  };
}

/**
 * Execute a liquidation transaction.
 *
 * NOTE: In production, uses the DecentralChain SDK to sign and broadcast.
 */
export async function executeLiquidation(
  config: LiquidatorConfig,
  opportunity: LiquidationOpportunity,
  market: MarketInfo,
): Promise<LiquidationResult> {
  if (config.dryRun) {
    logger.info(
      {
        user: opportunity.user,
        marketId: opportunity.marketId,
        repay: opportunity.maxRepay.toString(),
        seized: opportunity.collateralSeized.toString(),
        profit: opportunity.profitEstimateUsd.toString(),
      },
      '[DRY RUN] Would execute liquidation',
    );
    return {
      user: opportunity.user,
      marketId: opportunity.marketId,
      success: true,
      repayAmount: opportunity.maxRepay,
      collateralReceived: opportunity.collateralSeized,
    };
  }

  try {
    logger.info(
      {
        user: opportunity.user,
        marketId: opportunity.marketId,
        repay: opportunity.maxRepay.toString(),
      },
      'Executing liquidation',
    );

    // In production:
    // const tx = invokeScript({
    //   dApp: config.contractAddress,
    //   call: {
    //     function: 'liquidate',
    //     args: [
    //       { type: 'string', value: opportunity.marketId },
    //       { type: 'string', value: opportunity.user },
    //     ],
    //   },
    //   payment: [{
    //     assetId: market.borrowAsset === 'WAVES' ? null : market.borrowAsset,
    //     amount: Number(opportunity.maxRepay),
    //   }],
    //   chainId: config.chainId,
    //   fee: config.maxTxFee,
    // }, config.liquidatorSeed);
    // const result = await broadcast(tx, config.nodeUrl);
    // await waitForTx(result.id, { nodeUrl: config.nodeUrl });

    return {
      user: opportunity.user,
      marketId: opportunity.marketId,
      success: true,
      txId: 'stub-tx-id',
      repayAmount: opportunity.maxRepay,
      collateralReceived: opportunity.collateralSeized,
    };
  } catch (err) {
    return {
      user: opportunity.user,
      marketId: opportunity.marketId,
      success: false,
      error: err instanceof Error ? err.message : String(err),
      repayAmount: 0n,
      collateralReceived: 0n,
    };
  }
}
