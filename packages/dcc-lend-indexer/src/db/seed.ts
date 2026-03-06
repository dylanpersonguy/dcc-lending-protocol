/**
 * DCC Lending Protocol — Database Seed Script
 *
 * Populates the database with realistic demo data for local development.
 * Run with: pnpm db:seed
 */

import postgres from 'postgres';
import dotenv from 'dotenv';
import pino from 'pino';

dotenv.config();
const logger = pino({ name: 'db-seed' });

const SEED_SQL = `
-- ============================================================
-- Demo Markets
-- ============================================================
INSERT INTO markets (
  id, collateral_asset, borrow_asset,
  collateral_decimals, borrow_decimals,
  total_supplied, total_borrowed, total_reserves,
  borrow_index, supply_index,
  last_accrual_timestamp,
  liquidation_threshold_bps, liquidation_bonus_bps,
  close_factor_bps, collateral_factor_bps, reserve_factor_bps,
  paused, updated_at_block, updated_at_timestamp
) VALUES
  ('DCC_USDN',
   'DCC_mainnet_asset_id_placeholder_0001',
   'USDN_mainnet_asset_id_placeholder_001',
   8, 6,
   '2500000000000', '875000000000', '12500000000',
   '1045000000000000000', '1000000000000000000',
   ${Math.floor(Date.now() / 1000)},
   8000, 500, 5000, 7500, 1000,
   false, 3245678, ${Math.floor(Date.now() / 1000)}),

  ('BTC_USDN',
   'BTC_mainnet_asset_id_placeholder_0001',
   'USDN_mainnet_asset_id_placeholder_001',
   8, 6,
   '15000000000', '4200000000', '85000000',
   '1022000000000000000', '1000000000000000000',
   ${Math.floor(Date.now() / 1000)},
   8500, 500, 5000, 8000, 1500,
   false, 3245678, ${Math.floor(Date.now() / 1000)}),

  ('ETH_USDN',
   'ETH_mainnet_asset_id_placeholder_0001',
   'USDN_mainnet_asset_id_placeholder_001',
   8, 6,
   '120000000000', '38000000000', '520000000',
   '1031000000000000000', '1000000000000000000',
   ${Math.floor(Date.now() / 1000)},
   8200, 500, 5000, 7800, 1200,
   false, 3245678, ${Math.floor(Date.now() / 1000)})
ON CONFLICT (id) DO UPDATE SET
  total_supplied = EXCLUDED.total_supplied,
  total_borrowed = EXCLUDED.total_borrowed,
  total_reserves = EXCLUDED.total_reserves,
  updated_at_timestamp = EXCLUDED.updated_at_timestamp;

-- ============================================================
-- Demo Oracle Prices
-- ============================================================
INSERT INTO oracle_prices (asset_id, price, decimals, updated_at_block, updated_at_timestamp)
VALUES
  ('DCC_mainnet_asset_id_placeholder_0001', '2150000', 6, 3245678, ${Math.floor(Date.now() / 1000)}),
  ('BTC_mainnet_asset_id_placeholder_0001', '67450000000', 6, 3245678, ${Math.floor(Date.now() / 1000)}),
  ('ETH_mainnet_asset_id_placeholder_0001', '3285000000', 6, 3245678, ${Math.floor(Date.now() / 1000)}),
  ('USDN_mainnet_asset_id_placeholder_001', '1000000', 6, 3245678, ${Math.floor(Date.now() / 1000)})
ON CONFLICT (asset_id) DO UPDATE SET
  price = EXCLUDED.price,
  updated_at_timestamp = EXCLUDED.updated_at_timestamp;

-- ============================================================
-- Demo Positions
-- ============================================================
INSERT INTO positions (market_id, user_address, supplied, borrow_shares, collateral_enabled, updated_at_block, updated_at_timestamp)
VALUES
  ('DCC_USDN', '3NAkqW8bFMhEfNfEpYVKasGSmJFbhEbxKLz', '500000000000', '125000000000', true, 3245600, ${Math.floor(Date.now() / 1000)}),
  ('DCC_USDN', '3NBVqYXrapgJP9atQccdBPAgJPwHDKkh6A8', '180000000000', '45000000000', true, 3245610, ${Math.floor(Date.now() / 1000)}),
  ('DCC_USDN', '3N5GReLj8PErHR67yckVkzRmfJDnPvMtZV5', '320000000000', '0', true, 3245550, ${Math.floor(Date.now() / 1000)}),
  ('BTC_USDN', '3NAkqW8bFMhEfNfEpYVKasGSmJFbhEbxKLz', '2500000000', '700000000', true, 3245620, ${Math.floor(Date.now() / 1000)}),
  ('BTC_USDN', '3N7dKRxwMEmVJxZay7pcGEVdV1FbQGkGbAB', '5000000000', '1200000000', true, 3245630, ${Math.floor(Date.now() / 1000)}),
  ('ETH_USDN', '3NBVqYXrapgJP9atQccdBPAgJPwHDKkh6A8', '18000000000', '5500000000', true, 3245640, ${Math.floor(Date.now() / 1000)}),
  ('ETH_USDN', '3N5GReLj8PErHR67yckVkzRmfJDnPvMtZV5', '42000000000', '12000000000', true, 3245650, ${Math.floor(Date.now() / 1000)})
ON CONFLICT (market_id, user_address) DO UPDATE SET
  supplied = EXCLUDED.supplied,
  borrow_shares = EXCLUDED.borrow_shares,
  updated_at_timestamp = EXCLUDED.updated_at_timestamp;

-- ============================================================
-- Demo Events
-- ============================================================
INSERT INTO events (tx_id, block_height, "timestamp", event_type, market_id, user_address, amount, extra_data)
VALUES
  ('7YRw3qAKpUzBZwQmA9DLVr8jqg2kKGvW3nWfCKfxLm2B', 3245500, ${Math.floor(Date.now() / 1000) - 86400}, 'deposit', 'DCC_USDN', '3NAkqW8bFMhEfNfEpYVKasGSmJFbhEbxKLz', '500000000000', NULL),
  ('8ZSt4qBLqVzCZxRnB0EMsWk9jri3lLGvX4oGdDMfNn3C', 3245510, ${Math.floor(Date.now() / 1000) - 82800}, 'deposit', 'DCC_USDN', '3NBVqYXrapgJP9atQccdBPAgJPwHDKkh6A8', '180000000000', NULL),
  ('9ATu5rCMrWaDaySnC1FNtXl0ksk4mMHvY5pHeFOgOo4D', 3245520, ${Math.floor(Date.now() / 1000) - 79200}, 'borrow', 'DCC_USDN', '3NAkqW8bFMhEfNfEpYVKasGSmJFbhEbxKLz', '125000000000', NULL),
  ('1BUv6sDNsXbEbzToD2GOuYm1ltl5nNIwZ6qIfGPhPp5E', 3245530, ${Math.floor(Date.now() / 1000) - 72000}, 'deposit', 'BTC_USDN', '3NAkqW8bFMhEfNfEpYVKasGSmJFbhEbxKLz', '2500000000', NULL),
  ('2CVw7tEOtYcFcaUPE3HQvZn2mum6oOJxA7rJgGQiQq6F', 3245540, ${Math.floor(Date.now() / 1000) - 64800}, 'borrow', 'BTC_USDN', '3NAkqW8bFMhEfNfEpYVKasGSmJFbhEbxKLz', '700000000', NULL),
  ('3DWx8uFPuZdGdaVQF4IRwYo3nvn7pPKyB8sKhHRjRr7G', 3245550, ${Math.floor(Date.now() / 1000) - 57600}, 'deposit', 'DCC_USDN', '3N5GReLj8PErHR67yckVkzRmfJDnPvMtZV5', '320000000000', NULL),
  ('4EXy9vGQvAeHeEbWG5JSxZp4owp8qQLzC9tLiISjSs8H', 3245560, ${Math.floor(Date.now() / 1000) - 50400}, 'deposit', 'ETH_USDN', '3NBVqYXrapgJP9atQccdBPAgJPwHDKkh6A8', '18000000000', NULL),
  ('5FYz0wHRwBfIfFcXH6KTyAq5pxq9rRMaD0uMjJTkTt9I', 3245570, ${Math.floor(Date.now() / 1000) - 43200}, 'borrow', 'ETH_USDN', '3NBVqYXrapgJP9atQccdBPAgJPwHDKkh6A8', '5500000000', NULL),
  ('6GZa1xISxCgJgGdYI7LUzBr6qys0sSNbE1vNkKUlUu0J', 3245580, ${Math.floor(Date.now() / 1000) - 36000}, 'deposit', 'BTC_USDN', '3N7dKRxwMEmVJxZay7pcGEVdV1FbQGkGbAB', '5000000000', NULL),
  ('7H0b2yJTyDhKhHfZJ8MVaCr7rzt1tTObF2wOlLVmVv1K', 3245590, ${Math.floor(Date.now() / 1000) - 28800}, 'borrow', 'BTC_USDN', '3N7dKRxwMEmVJxZay7pcGEVdV1FbQGkGbAB', '1200000000', NULL),
  ('8I1c3zKUzEiLiIgAK9NWbDs8sAu2uUPcG3xPlMWnWw2L', 3245600, ${Math.floor(Date.now() / 1000) - 21600}, 'deposit', 'ETH_USDN', '3N5GReLj8PErHR67yckVkzRmfJDnPvMtZV5', '42000000000', NULL),
  ('9J2d40LVaFjMjJhBL0OXcEt9tBv3vVQdH4yQmNXoXx3M', 3245610, ${Math.floor(Date.now() / 1000) - 14400}, 'borrow', 'ETH_USDN', '3N5GReLj8PErHR67yckVkzRmfJDnPvMtZV5', '12000000000', NULL),
  ('0K3e51MWbGkNkKiCM1PYdFu0uCw4wWReI5zRnOYpYy4N', 3245620, ${Math.floor(Date.now() / 1000) - 7200}, 'repay', 'DCC_USDN', '3NBVqYXrapgJP9atQccdBPAgJPwHDKkh6A8', '10000000000', NULL),
  ('1L4f62NXcHlOlLjDN2QZeGv1vDx5xXSfJ6aSoOZqZz5O', 3245640, ${Math.floor(Date.now() / 1000) - 3600}, 'price_update', 'DCC_USDN', '3NAkqW8bFMhEfNfEpYVKasGSmJFbhEbxKLz', '2150000', NULL),
  ('2M5g73OYdImPmMkEN3RAfHw2wEy6yYTgK7bTpPAaAa6P', 3245650, ${Math.floor(Date.now() / 1000) - 1800}, 'liquidation', 'DCC_USDN', '3N9FakeAddressForLiquidatedUser00001', '25000000000', '{"liquidator": "3NAkqW8bFMhEfNfEpYVKasGSmJFbhEbxKLz", "seized": "30000000000"}');

-- ============================================================
-- Demo Market Snapshots (hourly over last 24h)
-- ============================================================
INSERT INTO market_snapshots (
  market_id, total_supplied, total_borrowed, total_reserves,
  borrow_index, supply_index, utilization_bps,
  borrow_rate_bps, supply_rate_bps, snapshot_timestamp, snapshot_block
)
VALUES
  ('DCC_USDN', '2300000000000', '780000000000', '10000000000', '1040000000000000000', '1000000000000000000', 3391, 420, 128, ${Math.floor(Date.now() / 1000) - 86400}, 3245400),
  ('DCC_USDN', '2350000000000', '800000000000', '10500000000', '1041000000000000000', '1000000000000000000', 3404, 425, 130, ${Math.floor(Date.now() / 1000) - 82800}, 3245420),
  ('DCC_USDN', '2380000000000', '820000000000', '11000000000', '1042000000000000000', '1000000000000000000', 3445, 432, 134, ${Math.floor(Date.now() / 1000) - 79200}, 3245440),
  ('DCC_USDN', '2400000000000', '840000000000', '11200000000', '1042500000000000000', '1000000000000000000', 3500, 440, 138, ${Math.floor(Date.now() / 1000) - 72000}, 3245460),
  ('DCC_USDN', '2420000000000', '850000000000', '11500000000', '1043000000000000000', '1000000000000000000', 3512, 442, 140, ${Math.floor(Date.now() / 1000) - 64800}, 3245480),
  ('DCC_USDN', '2440000000000', '855000000000', '11800000000', '1043500000000000000', '1000000000000000000', 3504, 441, 139, ${Math.floor(Date.now() / 1000) - 57600}, 3245500),
  ('DCC_USDN', '2450000000000', '860000000000', '12000000000', '1044000000000000000', '1000000000000000000', 3510, 442, 140, ${Math.floor(Date.now() / 1000) - 50400}, 3245520),
  ('DCC_USDN', '2460000000000', '862000000000', '12100000000', '1044200000000000000', '1000000000000000000', 3504, 441, 139, ${Math.floor(Date.now() / 1000) - 43200}, 3245540),
  ('DCC_USDN', '2470000000000', '865000000000', '12200000000', '1044500000000000000', '1000000000000000000', 3502, 441, 139, ${Math.floor(Date.now() / 1000) - 36000}, 3245560),
  ('DCC_USDN', '2480000000000', '868000000000', '12300000000', '1044700000000000000', '1000000000000000000', 3500, 440, 138, ${Math.floor(Date.now() / 1000) - 28800}, 3245580),
  ('DCC_USDN', '2485000000000', '870000000000', '12350000000', '1044800000000000000', '1000000000000000000', 3501, 440, 138, ${Math.floor(Date.now() / 1000) - 21600}, 3245600),
  ('DCC_USDN', '2490000000000', '872000000000', '12400000000', '1044900000000000000', '1000000000000000000', 3502, 441, 139, ${Math.floor(Date.now() / 1000) - 14400}, 3245620),
  ('DCC_USDN', '2495000000000', '874000000000', '12450000000', '1044950000000000000', '1000000000000000000', 3503, 441, 139, ${Math.floor(Date.now() / 1000) - 7200}, 3245640),
  ('DCC_USDN', '2500000000000', '875000000000', '12500000000', '1045000000000000000', '1000000000000000000', 3500, 440, 138, ${Math.floor(Date.now() / 1000)}, 3245678);

-- Update indexer state
UPDATE indexer_state SET last_processed_height = 3245678, last_processed_timestamp = ${Math.floor(Date.now() / 1000)} WHERE id = 1;
`;

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    logger.fatal('DATABASE_URL environment variable is required');
    process.exit(1);
  }

  const sql = postgres(databaseUrl);

  try {
    logger.info('Seeding demo data...');
    await sql.unsafe(SEED_SQL);
    logger.info('Seed complete — 3 markets, 4 oracle prices, 7 positions, 15 events, 14 snapshots');
  } catch (err) {
    logger.fatal({ error: err instanceof Error ? err.message : String(err) }, 'Seed failed');
    process.exit(1);
  } finally {
    await sql.end();
  }
}

main();
