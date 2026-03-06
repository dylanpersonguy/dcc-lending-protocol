/**
 * DCC Lending Protocol — Indexer Service Entry Point
 *
 * Runs the block ingestion poller and REST API server concurrently.
 */

import pino from 'pino';
import { loadIndexerConfig } from './config/index.js';
import { getDb, closeDb } from './db/client.js';
import { runIngestionCycle, initialSync } from './ingest/poller.js';
import { buildApi } from './api/routes.js';

const logger = pino({ name: 'dcc-indexer' });

async function main(): Promise<void> {
  const config = loadIndexerConfig();
  const db = getDb(config.databaseUrl) as any;

  logger.info(
    {
      nodeUrl: config.nodeUrl,
      contract: config.contractAddress,
      markets: config.marketIds,
      apiPort: config.apiPort,
    },
    'Starting DCC Indexer Service',
  );

  // Initial sync — read full contract state (non-fatal on failure)
  try {
    await initialSync(db, config);
  } catch (err) {
    logger.warn(
      { error: err instanceof Error ? err.message : String(err) },
      'Initial sync failed — starting API with existing DB state',
    );
  }

  // Start API server
  const api = await buildApi(db, config);
  await api.listen({ port: config.apiPort, host: config.apiHost });
  logger.info({ port: config.apiPort }, 'API server listening');

  // Start block ingestion loop
  let running = true;

  const shutdown = async () => {
    logger.info('Shutting down indexer...');
    running = false;
    await api.close();
    await closeDb();
    logger.info('Indexer stopped');
  };

  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());

  while (running) {
    try {
      const processed = await runIngestionCycle(db, config);
      if (processed === 0) {
        // No new blocks — wait before polling again
        await new Promise((resolve) => setTimeout(resolve, config.pollIntervalMs));
      }
    } catch (err) {
      logger.error(
        { error: err instanceof Error ? err.message : String(err) },
        'Ingestion cycle error',
      );
      await new Promise((resolve) => setTimeout(resolve, config.pollIntervalMs));
    }
  }
}

main().catch((err) => {
  logger.fatal({ error: err instanceof Error ? err.message : String(err) }, 'Fatal error');
  process.exit(1);
});
