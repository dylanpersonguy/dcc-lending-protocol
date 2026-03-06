/**
 * DCC Lending Protocol — REST API Routes (Fastify)
 *
 * Provides REST endpoints for markets, positions, events, and historical data.
 */

import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import cors from '@fastify/cors';
import pino from 'pino';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';

import type { IndexerConfig } from '../config/index.js';
import {
  getAllMarkets,
  getMarket,
  getPositionsByMarket,
  getPositionsByUser,
  getPosition,
  getAllOraclePrices,
  getOraclePrice,
  getEvents,
  getSnapshots,
  getIndexerState,
} from '../entities/repository.js';

type Db = PostgresJsDatabase<typeof import('../db/schema.js')>;

const logger = pino({ name: 'indexer-api' });

/* ------------------------------------------------------------------ */
/*  Query Param Helpers                                                */
/* ------------------------------------------------------------------ */

function paginate(query: Record<string, unknown>) {
  const page = Math.max(1, Number(query.page ?? 1));
  const pageSize = Math.min(200, Math.max(1, Number(query.pageSize ?? 50)));
  return { page, pageSize };
}

/* ------------------------------------------------------------------ */
/*  Build Fastify App                                                  */
/* ------------------------------------------------------------------ */

export async function buildApi(db: Db, config: IndexerConfig): Promise<FastifyInstance> {
  const app = Fastify({ logger: { level: config.logLevel } });

  if (config.corsEnabled) {
    await app.register(cors, { origin: true });
  }

  /* ---- Health ---- */

  app.get('/health', async () => {
    const state = await getIndexerState(db);
    return {
      status: 'ok',
      lastProcessedHeight: state.lastProcessedHeight,
      lastProcessedTimestamp: state.lastProcessedTimestamp,
    };
  });

  /* ---- Markets ---- */

  app.get('/api/v1/markets', async () => {
    const rows = await getAllMarkets(db);
    return { data: rows };
  });

  app.get<{ Params: { marketId: string } }>(
    '/api/v1/markets/:marketId',
    async (request, reply) => {
      const { marketId } = request.params;
      const market = await getMarket(db, marketId);
      if (!market) {
        reply.code(404);
        return { error: 'Market not found' };
      }
      return { data: market };
    },
  );

  /* ---- Positions ---- */

  app.get<{ Params: { marketId: string }; Querystring: Record<string, unknown> }>(
    '/api/v1/markets/:marketId/positions',
    async (request) => {
      const { marketId } = request.params;
      const { page, pageSize } = paginate(request.query);
      const result = await getPositionsByMarket(db, marketId, { page, pageSize });
      return {
        data: result.rows,
        total: result.total,
        page,
        pageSize,
        hasMore: page * pageSize < result.total,
      };
    },
  );

  app.get<{ Params: { userAddress: string } }>(
    '/api/v1/users/:userAddress/positions',
    async (request) => {
      const { userAddress } = request.params;
      const rows = await getPositionsByUser(db, userAddress);
      return { data: rows };
    },
  );

  app.get<{ Params: { marketId: string; userAddress: string } }>(
    '/api/v1/markets/:marketId/positions/:userAddress',
    async (request, reply) => {
      const { marketId, userAddress } = request.params;
      const position = await getPosition(db, marketId, userAddress);
      if (!position) {
        reply.code(404);
        return { error: 'Position not found' };
      }
      return { data: position };
    },
  );

  /* ---- Oracle Prices ---- */

  app.get('/api/v1/oracle/prices', async () => {
    const rows = await getAllOraclePrices(db);
    return { data: rows };
  });

  app.get<{ Params: { assetId: string } }>(
    '/api/v1/oracle/prices/:assetId',
    async (request, reply) => {
      const { assetId } = request.params;
      const price = await getOraclePrice(db, assetId);
      if (!price) {
        reply.code(404);
        return { error: 'Price not found' };
      }
      return { data: price };
    },
  );

  /* ---- Events ---- */

  app.get<{
    Querystring: {
      marketId?: string;
      userAddress?: string;
      eventType?: string;
      fromBlock?: string;
      toBlock?: string;
      page?: string;
      pageSize?: string;
    };
  }>('/api/v1/events', async (request) => {
    const { marketId, userAddress, eventType, fromBlock, toBlock } = request.query;
    const { page, pageSize } = paginate(request.query);

    const result = await getEvents(
      db,
      {
        marketId,
        userAddress,
        eventType,
        fromBlock: fromBlock ? Number(fromBlock) : undefined,
        toBlock: toBlock ? Number(toBlock) : undefined,
      },
      { page, pageSize },
    );

    return {
      data: result.rows,
      total: result.total,
      page,
      pageSize,
      hasMore: page * pageSize < result.total,
    };
  });

  /* ---- Historical Snapshots ---- */

  app.get<{
    Params: { marketId: string };
    Querystring: { from?: string; to?: string; limit?: string };
  }>('/api/v1/markets/:marketId/history', async (request) => {
    const { marketId } = request.params;
    const { from, to, limit } = request.query;
    const rows = await getSnapshots(db, marketId, {
      fromTimestamp: from ? Number(from) : undefined,
      toTimestamp: to ? Number(to) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
    return { data: rows };
  });

  /* ---- Summary / Stats ---- */

  app.get('/api/v1/stats', async () => {
    const mkts = await getAllMarkets(db);
    let totalSuppliedUsd = 0n;
    let totalBorrowedUsd = 0n;

    for (const m of mkts) {
      totalSuppliedUsd += BigInt(m.totalSupplied);
      totalBorrowedUsd += BigInt(m.totalBorrowed);
    }

    return {
      data: {
        totalMarkets: mkts.length,
        totalSupplied: totalSuppliedUsd.toString(),
        totalBorrowed: totalBorrowedUsd.toString(),
        activeMarkets: mkts.filter((m) => !m.paused).length,
      },
    };
  });

  return app;
}
