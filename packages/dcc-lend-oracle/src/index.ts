/**
 * DCC Lending Protocol — Oracle Publisher Entry Point
 *
 * Polls price sources at configured intervals and publishes
 * updates to the lending pool contract on DecentralChain.
 *
 * Usage:
 *   pnpm start        # Start the oracle publisher
 *   pnpm dev          # Start with auto-restart on changes
 */

import pino from 'pino';
import { runOracleCycle } from './services/aggregator.js';
import type { OracleConfig } from './types/index.js';

const logger = pino({ name: 'oracle-publisher' });

function loadConfig(): OracleConfig {
  const nodeUrl = process.env.NODE_URL ?? 'https://testnet.decentralchain.io';
  const chainId = process.env.CHAIN_ID ?? 'T';
  const feederSeed = process.env.ORACLE_FEEDER_SEED ?? '';
  const contractAddress = process.env.LENDING_POOL_ADDRESS ?? '';
  const pollIntervalMs = parseInt(process.env.ORACLE_POLL_INTERVAL_MS ?? '30000', 10);

  if (!feederSeed) {
    logger.fatal('ORACLE_FEEDER_SEED is required');
    process.exit(1);
  }

  if (!contractAddress) {
    logger.fatal('LENDING_POOL_ADDRESS is required');
    process.exit(1);
  }

  return {
    nodeUrl,
    chainId,
    feederSeed,
    contractAddress,
    pollIntervalMs,
    txFee: 500_000,
    assets: [
      {
        assetId: 'WAVES',
        name: 'DCC',
        sources: [
          {
            id: 'binance-dcc',
            type: 'binance',
            endpoint: 'https://api.binance.com/api/v3/ticker/price',
            symbol: 'WAVESUSDT',
            timeoutMs: 5000,
          },
          {
            id: 'coingecko-dcc',
            type: 'coingecko',
            endpoint: 'https://api.coingecko.com/api/v3/simple/price',
            symbol: 'waves',
            timeoutMs: 10000,
          },
        ],
        maxStalenessSeconds: 300,
        deviationThresholdBps: 50,
        maxDeviationBps: 5000,
        priceDecimals: 6,
      },
      // Add more assets as markets are listed
    ],
  };
}

async function main() {
  const config = loadConfig();

  logger.info(
    {
      nodeUrl: config.nodeUrl,
      contract: config.contractAddress,
      assets: config.assets.map((a) => a.assetId),
      pollInterval: config.pollIntervalMs,
    },
    'Oracle publisher starting',
  );

  // Run initial cycle
  await runOracleCycle(config);

  // Start polling loop
  const interval = setInterval(async () => {
    try {
      await runOracleCycle(config);
    } catch (err) {
      logger.error({ error: err instanceof Error ? err.message : String(err) }, 'Cycle failed');
    }
  }, config.pollIntervalMs);

  // Graceful shutdown
  const shutdown = () => {
    logger.info('Shutting down oracle publisher...');
    clearInterval(interval);
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  logger.fatal({ error: err instanceof Error ? err.message : String(err) }, 'Fatal error');
  process.exit(1);
});
