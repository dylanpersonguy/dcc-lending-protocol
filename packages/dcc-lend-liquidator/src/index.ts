/**
 * DCC Lending Protocol — Liquidator Bot Entry Point
 *
 * Periodically scans all markets for under-collateralized positions
 * and executes profitable liquidations.
 */

import pino from 'pino';

import type { LiquidatorConfig, MarketInfo, EvaluatedPosition } from './types/index.js';
import { fetchMarketInfo, scanPositions, readOraclePrice } from './services/scanner.js';
import {
  evaluatePosition,
  computeLiquidationOpportunity,
  executeLiquidation,
} from './services/engine.js';

const logger = pino({ name: 'dcc-liquidator' });

/* ------------------------------------------------------------------ */
/*  Config                                                            */
/* ------------------------------------------------------------------ */

function loadConfig(): LiquidatorConfig {
  const nodeUrl = process.env.NODE_URL ?? 'https://nodes-testnet.wavesnodes.com';
  const contractAddress = process.env.CONTRACT_ADDRESS;
  const liquidatorSeed = process.env.LIQUIDATOR_SEED;
  const chainId = process.env.CHAIN_ID ?? 'T';
  const marketIds = (process.env.MARKET_IDS ?? '').split(',').filter(Boolean);
  const pollIntervalMs = parseInt(process.env.POLL_INTERVAL_MS ?? '15000', 10);
  const minProfitUsd = BigInt(process.env.MIN_PROFIT_USD ?? '1000000'); // $1 in PRICE_PRECISION
  const maxTxFee = parseInt(process.env.MAX_TX_FEE ?? '900000', 10);
  const dryRun = process.env.DRY_RUN === 'true';

  if (!contractAddress) throw new Error('CONTRACT_ADDRESS env var required');
  if (!liquidatorSeed && !dryRun) throw new Error('LIQUIDATOR_SEED env var required');
  if (marketIds.length === 0) throw new Error('MARKET_IDS env var required');

  return {
    nodeUrl,
    contractAddress,
    liquidatorSeed: liquidatorSeed ?? '',
    chainId,
    marketIds,
    pollIntervalMs,
    minProfitUsd,
    maxTxFee,
    dryRun,
  };
}

/* ------------------------------------------------------------------ */
/*  Single Cycle                                                      */
/* ------------------------------------------------------------------ */

async function runLiquidationCycle(config: LiquidatorConfig): Promise<void> {
  const { nodeUrl, contractAddress, marketIds } = config;
  let totalOpportunities = 0;
  let totalExecuted = 0;

  for (const marketId of marketIds) {
    try {
      // 1. Fetch market info
      const market = await fetchMarketInfo(nodeUrl, contractAddress, marketId);
      if (market.paused) {
        logger.debug({ marketId }, 'Market paused — skipping');
        continue;
      }

      // 2. Scan positions
      const positions = await scanPositions(nodeUrl, contractAddress, marketId);
      logger.info({ marketId, positionCount: positions.length }, 'Scanned positions');

      // 3. Evaluate each position
      for (const pos of positions) {
        try {
          const evaluated = await evaluatePosition(nodeUrl, contractAddress, pos, market);

          if (!evaluated.isLiquidatable) continue;

          // 4. Compute opportunity
          const collateralPrice = await readOraclePrice(
            nodeUrl,
            contractAddress,
            market.collateralAsset,
          );
          const borrowPrice = await readOraclePrice(
            nodeUrl,
            contractAddress,
            market.borrowAsset,
          );

          const opportunity = computeLiquidationOpportunity(
            evaluated,
            market,
            collateralPrice,
            borrowPrice,
          );

          if (!opportunity) continue;
          totalOpportunities++;

          // 5. Profitability check
          if (opportunity.profitEstimateUsd < config.minProfitUsd) {
            logger.debug(
              {
                user: pos.user,
                profit: opportunity.profitEstimateUsd.toString(),
                minProfit: config.minProfitUsd.toString(),
              },
              'Opportunity below min profit threshold',
            );
            continue;
          }

          // 6. Execute
          const result = await executeLiquidation(config, opportunity, market);
          if (result.success) {
            totalExecuted++;
            logger.info(
              {
                user: result.user,
                marketId: result.marketId,
                txId: result.txId,
                repay: result.repayAmount.toString(),
                seized: result.collateralReceived.toString(),
              },
              'Liquidation executed successfully',
            );
          } else {
            logger.error(
              { user: result.user, error: result.error },
              'Liquidation failed',
            );
          }
        } catch (err) {
          logger.error(
            { user: pos.user, error: err instanceof Error ? err.message : String(err) },
            'Error evaluating/liquidating position',
          );
        }
      }
    } catch (err) {
      logger.error(
        { marketId, error: err instanceof Error ? err.message : String(err) },
        'Error processing market',
      );
    }
  }

  logger.info(
    { opportunities: totalOpportunities, executed: totalExecuted },
    'Liquidation cycle complete',
  );
}

/* ------------------------------------------------------------------ */
/*  Main Loop                                                         */
/* ------------------------------------------------------------------ */

async function main(): Promise<void> {
  const config = loadConfig();

  logger.info(
    {
      nodeUrl: config.nodeUrl,
      contract: config.contractAddress,
      markets: config.marketIds,
      pollMs: config.pollIntervalMs,
      minProfitUsd: config.minProfitUsd.toString(),
      dryRun: config.dryRun,
    },
    'Starting DCC Liquidator Bot',
  );

  let running = true;

  const shutdown = () => {
    logger.info('Shutting down liquidator...');
    running = false;
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  while (running) {
    try {
      await runLiquidationCycle(config);
    } catch (err) {
      logger.error(
        { error: err instanceof Error ? err.message : String(err) },
        'Unhandled error in liquidation cycle',
      );
    }

    // Wait
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, config.pollIntervalMs);
      if (!running) {
        clearTimeout(timer);
        resolve();
      }
    });
  }

  logger.info('Liquidator stopped');
}

main().catch((err) => {
  logger.fatal({ error: err instanceof Error ? err.message : String(err) }, 'Fatal error');
  process.exit(1);
});
