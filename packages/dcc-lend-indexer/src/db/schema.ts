/**
 * DCC Lending Protocol — Drizzle Schema (PostgreSQL)
 *
 * Defines all tables for the indexer database using Drizzle ORM.
 */

import {
  pgTable,
  varchar,
  text,
  integer,
  bigint,
  boolean,
  serial,
  timestamp,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

/* ------------------------------------------------------------------ */
/*  Markets                                                            */
/* ------------------------------------------------------------------ */

export const markets = pgTable(
  'markets',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    collateralAsset: varchar('collateral_asset', { length: 64 }).notNull(),
    borrowAsset: varchar('borrow_asset', { length: 64 }).notNull(),
    collateralDecimals: integer('collateral_decimals').notNull().default(8),
    borrowDecimals: integer('borrow_decimals').notNull().default(8),
    totalSupplied: text('total_supplied').notNull().default('0'),
    totalBorrowed: text('total_borrowed').notNull().default('0'),
    totalReserves: text('total_reserves').notNull().default('0'),
    borrowIndex: text('borrow_index').notNull().default('1000000000000000000'),
    supplyIndex: text('supply_index').notNull().default('1000000000000000000'),
    lastAccrualTimestamp: integer('last_accrual_timestamp').notNull().default(0),
    liquidationThresholdBps: integer('liquidation_threshold_bps').notNull().default(8000),
    liquidationBonusBps: integer('liquidation_bonus_bps').notNull().default(500),
    closeFactorBps: integer('close_factor_bps').notNull().default(5000),
    collateralFactorBps: integer('collateral_factor_bps').notNull().default(7500),
    reserveFactorBps: integer('reserve_factor_bps').notNull().default(1000),
    paused: boolean('paused').notNull().default(false),
    updatedAtBlock: integer('updated_at_block').notNull().default(0),
    updatedAtTimestamp: integer('updated_at_timestamp').notNull().default(0),
  },
);

/* ------------------------------------------------------------------ */
/*  Positions                                                          */
/* ------------------------------------------------------------------ */

export const positions = pgTable(
  'positions',
  {
    id: serial('id').primaryKey(),
    marketId: varchar('market_id', { length: 64 })
      .notNull()
      .references(() => markets.id),
    userAddress: varchar('user_address', { length: 64 }).notNull(),
    supplied: text('supplied').notNull().default('0'),
    borrowShares: text('borrow_shares').notNull().default('0'),
    collateralEnabled: boolean('collateral_enabled').notNull().default(true),
    updatedAtBlock: integer('updated_at_block').notNull().default(0),
    updatedAtTimestamp: integer('updated_at_timestamp').notNull().default(0),
  },
  (table) => ({
    marketUserIdx: uniqueIndex('idx_positions_market_user').on(table.marketId, table.userAddress),
    userIdx: index('idx_positions_user').on(table.userAddress),
  }),
);

/* ------------------------------------------------------------------ */
/*  Oracle Prices                                                      */
/* ------------------------------------------------------------------ */

export const oraclePrices = pgTable(
  'oracle_prices',
  {
    id: serial('id').primaryKey(),
    assetId: varchar('asset_id', { length: 64 }).notNull().unique(),
    price: text('price').notNull().default('0'),
    decimals: integer('decimals').notNull().default(6),
    updatedAtBlock: integer('updated_at_block').notNull().default(0),
    updatedAtTimestamp: integer('updated_at_timestamp').notNull().default(0),
  },
  (table) => ({
    assetIdx: uniqueIndex('idx_oracle_prices_asset').on(table.assetId),
  }),
);

/* ------------------------------------------------------------------ */
/*  Events                                                             */
/* ------------------------------------------------------------------ */

export const events = pgTable(
  'events',
  {
    id: serial('id').primaryKey(),
    txId: varchar('tx_id', { length: 64 }).notNull(),
    blockHeight: integer('block_height').notNull(),
    timestamp: integer('timestamp').notNull(),
    eventType: varchar('event_type', { length: 32 }).notNull(),
    marketId: varchar('market_id', { length: 64 }).notNull(),
    userAddress: varchar('user_address', { length: 64 }).notNull(),
    amount: text('amount').notNull().default('0'),
    extraData: text('extra_data'), // JSON string
  },
  (table) => ({
    blockIdx: index('idx_events_block').on(table.blockHeight),
    marketIdx: index('idx_events_market').on(table.marketId),
    userIdx: index('idx_events_user').on(table.userAddress),
    typeIdx: index('idx_events_type').on(table.eventType),
    txIdx: index('idx_events_tx').on(table.txId),
  }),
);

/* ------------------------------------------------------------------ */
/*  Market Snapshots (hourly)                                          */
/* ------------------------------------------------------------------ */

export const marketSnapshots = pgTable(
  'market_snapshots',
  {
    id: serial('id').primaryKey(),
    marketId: varchar('market_id', { length: 64 })
      .notNull()
      .references(() => markets.id),
    totalSupplied: text('total_supplied').notNull().default('0'),
    totalBorrowed: text('total_borrowed').notNull().default('0'),
    totalReserves: text('total_reserves').notNull().default('0'),
    borrowIndex: text('borrow_index').notNull().default('0'),
    supplyIndex: text('supply_index').notNull().default('0'),
    utilizationBps: integer('utilization_bps').notNull().default(0),
    borrowRateBps: integer('borrow_rate_bps').notNull().default(0),
    supplyRateBps: integer('supply_rate_bps').notNull().default(0),
    snapshotTimestamp: integer('snapshot_timestamp').notNull(),
    snapshotBlock: integer('snapshot_block').notNull(),
  },
  (table) => ({
    marketTimestampIdx: index('idx_snapshots_market_ts').on(table.marketId, table.snapshotTimestamp),
  }),
);

/* ------------------------------------------------------------------ */
/*  Indexer State (singleton)                                          */
/* ------------------------------------------------------------------ */

export const indexerState = pgTable('indexer_state', {
  id: integer('id').primaryKey().default(1),
  lastProcessedHeight: integer('last_processed_height').notNull().default(0),
  lastProcessedTimestamp: integer('last_processed_timestamp').notNull().default(0),
});
