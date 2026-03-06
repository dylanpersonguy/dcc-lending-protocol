/**
 * DCC Lending Protocol — Example Market Configurations
 *
 * These are curated v1 market definitions for testnet.
 * Each market is an isolated lending pair.
 */

import type { MarketConfig } from '../schemas.js';

/**
 * DCC / USDN Market
 *
 * Collateral: DCC (native token, 8 decimals)
 * Borrow: USDN (stablecoin, 6 decimals)
 */
export const DCC_USDN_MARKET: MarketConfig = {
  marketId: 'DCC_USDN',
  collateralAssetId: 'DCC',
  borrowAssetId: 'USDN',
  collateralDecimals: 8,
  borrowDecimals: 6,
  oracleKey: 'DCC',

  maxLtvBps: 7_000n, // 70%
  liquidationThresholdBps: 8_000n, // 80%
  liquidationBonusBps: 500n, // 5%
  reserveFactorBps: 1_000n, // 10%
  closeFactorBps: 5_000n, // 50%

  supplyCap: 10_000_000_00000000n, // 10M DCC (8 decimals)
  borrowCap: 5_000_000_000000n, // 5M USDN (6 decimals)

  interestRateModel: {
    baseRateBps: 200n, // 2% base
    slope1Bps: 1_000n, // 10% slope below kink
    slope2Bps: 30_000n, // 300% slope above kink
    kinkUtilizationBps: 8_000n, // 80% kink
  },
};

/**
 * BTC_DCC / USDN Market
 *
 * Collateral: Wrapped BTC (8 decimals)
 * Borrow: USDN (stablecoin, 6 decimals)
 */
export const BTC_USDN_MARKET: MarketConfig = {
  marketId: 'BTC_USDN',
  collateralAssetId: 'BTC_DCC',
  borrowAssetId: 'USDN',
  collateralDecimals: 8,
  borrowDecimals: 6,
  oracleKey: 'BTC',

  maxLtvBps: 7_500n, // 75%
  liquidationThresholdBps: 8_500n, // 85%
  liquidationBonusBps: 500n, // 5%
  reserveFactorBps: 1_500n, // 15%
  closeFactorBps: 5_000n, // 50%

  supplyCap: 100_00000000n, // 100 BTC (8 decimals)
  borrowCap: 3_000_000_000000n, // 3M USDN (6 decimals)

  interestRateModel: {
    baseRateBps: 100n, // 1% base
    slope1Bps: 800n, // 8% slope below kink
    slope2Bps: 25_000n, // 250% slope above kink
    kinkUtilizationBps: 8_500n, // 85% kink
  },
};

/**
 * ETH_DCC / USDN Market
 *
 * Collateral: Wrapped ETH (8 decimals)
 * Borrow: USDN (stablecoin, 6 decimals)
 */
export const ETH_USDN_MARKET: MarketConfig = {
  marketId: 'ETH_USDN',
  collateralAssetId: 'ETH_DCC',
  borrowAssetId: 'USDN',
  collateralDecimals: 8,
  borrowDecimals: 6,
  oracleKey: 'ETH',

  maxLtvBps: 7_500n, // 75%
  liquidationThresholdBps: 8_200n, // 82%
  liquidationBonusBps: 500n, // 5%
  reserveFactorBps: 1_000n, // 10%
  closeFactorBps: 5_000n, // 50%

  supplyCap: 2_000_00000000n, // 2000 ETH (8 decimals)
  borrowCap: 4_000_000_000000n, // 4M USDN (6 decimals)

  interestRateModel: {
    baseRateBps: 150n, // 1.5% base
    slope1Bps: 900n, // 9% slope below kink
    slope2Bps: 28_000n, // 280% slope above kink
    kinkUtilizationBps: 8_000n, // 80% kink
  },
};

/** All v1 markets */
export const ALL_MARKETS: MarketConfig[] = [DCC_USDN_MARKET, BTC_USDN_MARKET, ETH_USDN_MARKET];
