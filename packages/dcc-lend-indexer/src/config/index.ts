/**
 * DCC Lending Protocol — Indexer Configuration
 */

import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

export const IndexerConfigSchema = z.object({
  /** DecentralChain node REST URL */
  nodeUrl: z.string().url().default('https://nodes-testnet.wavesnodes.com'),

  /** Lending pool contract address */
  contractAddress: z.string().min(20),

  /** PostgreSQL connection string */
  databaseUrl: z.string().url(),

  /** Market IDs to index (comma-separated) */
  marketIds: z.array(z.string()).min(1),

  /** Polling interval in milliseconds for new blocks */
  pollIntervalMs: z.number().int().positive().default(5000),

  /** Block height to start indexing from (0 = latest) */
  startBlock: z.number().int().nonnegative().default(0),

  /** API server port */
  apiPort: z.number().int().positive().default(3100),

  /** API server host */
  apiHost: z.string().default('0.0.0.0'),

  /** Enable CORS (for dev) */
  corsEnabled: z.boolean().default(true),

  /** How often to take market snapshots (in seconds) */
  snapshotIntervalSec: z.number().int().positive().default(3600),

  /** Log level */
  logLevel: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
});

export type IndexerConfig = z.infer<typeof IndexerConfigSchema>;

export function loadIndexerConfig(): IndexerConfig {
  const raw = {
    nodeUrl: process.env.NODE_URL,
    contractAddress: process.env.CONTRACT_ADDRESS,
    databaseUrl: process.env.DATABASE_URL,
    marketIds: (process.env.MARKET_IDS ?? '').split(',').filter(Boolean),
    pollIntervalMs: process.env.POLL_INTERVAL_MS
      ? parseInt(process.env.POLL_INTERVAL_MS, 10)
      : undefined,
    startBlock: process.env.START_BLOCK ? parseInt(process.env.START_BLOCK, 10) : undefined,
    apiPort: process.env.API_PORT ? parseInt(process.env.API_PORT, 10) : undefined,
    apiHost: process.env.API_HOST,
    corsEnabled: process.env.CORS_ENABLED !== 'false',
    snapshotIntervalSec: process.env.SNAPSHOT_INTERVAL_SEC
      ? parseInt(process.env.SNAPSHOT_INTERVAL_SEC, 10)
      : undefined,
    logLevel: process.env.LOG_LEVEL,
  };

  return IndexerConfigSchema.parse(raw);
}
