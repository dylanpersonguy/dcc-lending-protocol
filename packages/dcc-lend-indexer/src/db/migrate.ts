/**
 * DCC Lending Protocol — Database Migration Script
 *
 * Creates tables if they don't exist.
 * Run with: pnpm db:migrate
 */

import postgres from 'postgres';
import dotenv from 'dotenv';
import pino from 'pino';

dotenv.config();
const logger = pino({ name: 'db-migrate' });

const DDL = `
-- Markets table
CREATE TABLE IF NOT EXISTS markets (
  id VARCHAR(64) PRIMARY KEY,
  collateral_asset VARCHAR(64) NOT NULL,
  borrow_asset VARCHAR(64) NOT NULL,
  collateral_decimals INTEGER NOT NULL DEFAULT 8,
  borrow_decimals INTEGER NOT NULL DEFAULT 8,
  total_supplied TEXT NOT NULL DEFAULT '0',
  total_borrowed TEXT NOT NULL DEFAULT '0',
  total_reserves TEXT NOT NULL DEFAULT '0',
  borrow_index TEXT NOT NULL DEFAULT '1000000000000000000',
  supply_index TEXT NOT NULL DEFAULT '1000000000000000000',
  last_accrual_timestamp INTEGER NOT NULL DEFAULT 0,
  liquidation_threshold_bps INTEGER NOT NULL DEFAULT 8000,
  liquidation_bonus_bps INTEGER NOT NULL DEFAULT 500,
  close_factor_bps INTEGER NOT NULL DEFAULT 5000,
  collateral_factor_bps INTEGER NOT NULL DEFAULT 7500,
  reserve_factor_bps INTEGER NOT NULL DEFAULT 1000,
  paused BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at_block INTEGER NOT NULL DEFAULT 0,
  updated_at_timestamp INTEGER NOT NULL DEFAULT 0
);

-- Positions table
CREATE TABLE IF NOT EXISTS positions (
  id SERIAL PRIMARY KEY,
  market_id VARCHAR(64) NOT NULL REFERENCES markets(id),
  user_address VARCHAR(64) NOT NULL,
  supplied TEXT NOT NULL DEFAULT '0',
  borrow_shares TEXT NOT NULL DEFAULT '0',
  collateral_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at_block INTEGER NOT NULL DEFAULT 0,
  updated_at_timestamp INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_positions_market_user
  ON positions (market_id, user_address);
CREATE INDEX IF NOT EXISTS idx_positions_user
  ON positions (user_address);

-- Oracle prices table
CREATE TABLE IF NOT EXISTS oracle_prices (
  id SERIAL PRIMARY KEY,
  asset_id VARCHAR(64) NOT NULL UNIQUE,
  price TEXT NOT NULL DEFAULT '0',
  decimals INTEGER NOT NULL DEFAULT 6,
  updated_at_block INTEGER NOT NULL DEFAULT 0,
  updated_at_timestamp INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_oracle_prices_asset
  ON oracle_prices (asset_id);

-- Events table
CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  tx_id VARCHAR(64) NOT NULL,
  block_height INTEGER NOT NULL,
  "timestamp" INTEGER NOT NULL,
  event_type VARCHAR(32) NOT NULL,
  market_id VARCHAR(64) NOT NULL,
  user_address VARCHAR(64) NOT NULL,
  amount TEXT NOT NULL DEFAULT '0',
  extra_data TEXT
);
CREATE INDEX IF NOT EXISTS idx_events_block ON events (block_height);
CREATE INDEX IF NOT EXISTS idx_events_market ON events (market_id);
CREATE INDEX IF NOT EXISTS idx_events_user ON events (user_address);
CREATE INDEX IF NOT EXISTS idx_events_type ON events (event_type);
CREATE INDEX IF NOT EXISTS idx_events_tx ON events (tx_id);

-- Market snapshots table (hourly)
CREATE TABLE IF NOT EXISTS market_snapshots (
  id SERIAL PRIMARY KEY,
  market_id VARCHAR(64) NOT NULL REFERENCES markets(id),
  total_supplied TEXT NOT NULL DEFAULT '0',
  total_borrowed TEXT NOT NULL DEFAULT '0',
  total_reserves TEXT NOT NULL DEFAULT '0',
  borrow_index TEXT NOT NULL DEFAULT '0',
  supply_index TEXT NOT NULL DEFAULT '0',
  utilization_bps INTEGER NOT NULL DEFAULT 0,
  borrow_rate_bps INTEGER NOT NULL DEFAULT 0,
  supply_rate_bps INTEGER NOT NULL DEFAULT 0,
  snapshot_timestamp INTEGER NOT NULL,
  snapshot_block INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_snapshots_market_ts
  ON market_snapshots (market_id, snapshot_timestamp);

-- Indexer state (singleton)
CREATE TABLE IF NOT EXISTS indexer_state (
  id INTEGER PRIMARY KEY DEFAULT 1,
  last_processed_height INTEGER NOT NULL DEFAULT 0,
  last_processed_timestamp INTEGER NOT NULL DEFAULT 0
);
INSERT INTO indexer_state (id, last_processed_height, last_processed_timestamp)
VALUES (1, 0, 0)
ON CONFLICT (id) DO NOTHING;
`;

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    logger.fatal('DATABASE_URL environment variable is required');
    process.exit(1);
  }

  const sql = postgres(databaseUrl);

  try {
    logger.info('Running migrations...');
    await sql.unsafe(DDL);
    logger.info('Migrations complete');
  } catch (err) {
    logger.fatal({ error: err instanceof Error ? err.message : String(err) }, 'Migration failed');
    process.exit(1);
  } finally {
    await sql.end();
  }
}

main();
