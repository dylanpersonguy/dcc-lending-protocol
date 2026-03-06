/**
 * DCC Lending Protocol — Entity Repository Layer
 *
 * CRUD operations for all DB entities using Drizzle ORM.
 */

import { eq, and, desc, asc, sql, gte, lte } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';

import {
  markets,
  positions,
  oraclePrices,
  events,
  marketSnapshots,
  indexerState,
} from '../db/schema.js';
import type * as schema from '../db/schema.js';

type Db = PostgresJsDatabase<typeof import('../db/schema.js')>;

/* ------------------------------------------------------------------ */
/*  Markets                                                            */
/* ------------------------------------------------------------------ */

export async function upsertMarket(db: Db, data: typeof markets.$inferInsert) {
  return db
    .insert(markets)
    .values(data)
    .onConflictDoUpdate({
      target: markets.id,
      set: {
        totalSupplied: data.totalSupplied,
        totalBorrowed: data.totalBorrowed,
        totalReserves: data.totalReserves,
        borrowIndex: data.borrowIndex,
        supplyIndex: data.supplyIndex,
        lastAccrualTimestamp: data.lastAccrualTimestamp,
        paused: data.paused,
        updatedAtBlock: data.updatedAtBlock,
        updatedAtTimestamp: data.updatedAtTimestamp,
      },
    });
}

export async function getMarket(db: Db, marketId: string) {
  const rows = await db.select().from(markets).where(eq(markets.id, marketId)).limit(1);
  return rows[0] ?? null;
}

export async function getAllMarkets(db: Db) {
  return db.select().from(markets).orderBy(asc(markets.id));
}

/* ------------------------------------------------------------------ */
/*  Positions                                                          */
/* ------------------------------------------------------------------ */

export async function upsertPosition(db: Db, data: typeof positions.$inferInsert) {
  return db
    .insert(positions)
    .values(data)
    .onConflictDoUpdate({
      target: [positions.marketId, positions.userAddress],
      set: {
        supplied: data.supplied,
        borrowShares: data.borrowShares,
        collateralEnabled: data.collateralEnabled,
        updatedAtBlock: data.updatedAtBlock,
        updatedAtTimestamp: data.updatedAtTimestamp,
      },
    });
}

export async function getPosition(db: Db, marketId: string, userAddress: string) {
  const rows = await db
    .select()
    .from(positions)
    .where(and(eq(positions.marketId, marketId), eq(positions.userAddress, userAddress)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getPositionsByUser(db: Db, userAddress: string) {
  return db.select().from(positions).where(eq(positions.userAddress, userAddress));
}

export async function getPositionsByMarket(
  db: Db,
  marketId: string,
  opts: { page: number; pageSize: number } = { page: 1, pageSize: 50 },
) {
  const offset = (opts.page - 1) * opts.pageSize;
  const rows = await db
    .select()
    .from(positions)
    .where(eq(positions.marketId, marketId))
    .limit(opts.pageSize)
    .offset(offset);

  const countResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(positions)
    .where(eq(positions.marketId, marketId));

  return { rows, total: Number(countResult[0]?.count ?? 0) };
}

/* ------------------------------------------------------------------ */
/*  Oracle Prices                                                      */
/* ------------------------------------------------------------------ */

export async function upsertOraclePrice(db: Db, data: typeof oraclePrices.$inferInsert) {
  return db
    .insert(oraclePrices)
    .values(data)
    .onConflictDoUpdate({
      target: oraclePrices.assetId,
      set: {
        price: data.price,
        updatedAtBlock: data.updatedAtBlock,
        updatedAtTimestamp: data.updatedAtTimestamp,
      },
    });
}

export async function getOraclePrice(db: Db, assetId: string) {
  const rows = await db
    .select()
    .from(oraclePrices)
    .where(eq(oraclePrices.assetId, assetId))
    .limit(1);
  return rows[0] ?? null;
}

export async function getAllOraclePrices(db: Db) {
  return db.select().from(oraclePrices);
}

/* ------------------------------------------------------------------ */
/*  Events                                                             */
/* ------------------------------------------------------------------ */

export async function insertEvent(db: Db, data: typeof events.$inferInsert) {
  return db.insert(events).values(data);
}

export async function getEvents(
  db: Db,
  filters: {
    marketId?: string;
    userAddress?: string;
    eventType?: string;
    fromBlock?: number;
    toBlock?: number;
  },
  opts: { page: number; pageSize: number } = { page: 1, pageSize: 50 },
) {
  const offset = (opts.page - 1) * opts.pageSize;
  const conditions: ReturnType<typeof eq>[] = [];

  if (filters.marketId) conditions.push(eq(events.marketId, filters.marketId));
  if (filters.userAddress) conditions.push(eq(events.userAddress, filters.userAddress));
  if (filters.eventType) conditions.push(eq(events.eventType, filters.eventType));
  if (filters.fromBlock != null) conditions.push(gte(events.blockHeight, filters.fromBlock));
  if (filters.toBlock != null) conditions.push(lte(events.blockHeight, filters.toBlock));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const rows = await db
    .select()
    .from(events)
    .where(where)
    .orderBy(desc(events.blockHeight), desc(events.id))
    .limit(opts.pageSize)
    .offset(offset);

  const countResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(events)
    .where(where);

  return { rows, total: Number(countResult[0]?.count ?? 0) };
}

/* ------------------------------------------------------------------ */
/*  Market Snapshots                                                   */
/* ------------------------------------------------------------------ */

export async function insertSnapshot(db: Db, data: typeof marketSnapshots.$inferInsert) {
  return db.insert(marketSnapshots).values(data);
}

export async function getSnapshots(
  db: Db,
  marketId: string,
  opts: { fromTimestamp?: number; toTimestamp?: number; limit?: number } = {},
) {
  const conditions: ReturnType<typeof eq>[] = [eq(marketSnapshots.marketId, marketId)];
  if (opts.fromTimestamp != null)
    conditions.push(gte(marketSnapshots.snapshotTimestamp, opts.fromTimestamp));
  if (opts.toTimestamp != null)
    conditions.push(lte(marketSnapshots.snapshotTimestamp, opts.toTimestamp));

  return db
    .select()
    .from(marketSnapshots)
    .where(and(...conditions))
    .orderBy(asc(marketSnapshots.snapshotTimestamp))
    .limit(opts.limit ?? 720);
}

/* ------------------------------------------------------------------ */
/*  Indexer State                                                      */
/* ------------------------------------------------------------------ */

export async function getIndexerState(db: Db) {
  const rows = await db.select().from(indexerState).where(eq(indexerState.id, 1)).limit(1);
  return rows[0] ?? { lastProcessedHeight: 0, lastProcessedTimestamp: 0 };
}

export async function updateIndexerState(db: Db, height: number, timestamp: number) {
  return db
    .update(indexerState)
    .set({ lastProcessedHeight: height, lastProcessedTimestamp: timestamp })
    .where(eq(indexerState.id, 1));
}
