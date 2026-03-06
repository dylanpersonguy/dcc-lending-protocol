/**
 * DCC Lending Protocol — Block Ingestion Service
 *
 * Polls the DecentralChain node for new blocks, parses contract
 * state changes, and writes them to the database.
 */

import pino from 'pino';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';

import type { IndexerConfig } from '../config/index.js';
import type { BlockDataEntry, BlockTransaction } from '../types/index.js';
import {
  upsertMarket,
  upsertPosition,
  upsertOraclePrice,
  insertEvent,
  insertSnapshot,
  getIndexerState,
  updateIndexerState,
  getMarket,
} from '../entities/repository.js';

type Db = PostgresJsDatabase<typeof import('../db/schema.js')>;

const logger = pino({ name: 'indexer-ingest' });

/* ------------------------------------------------------------------ */
/*  Node API Helpers                                                   */
/* ------------------------------------------------------------------ */

async function fetchCurrentHeight(nodeUrl: string): Promise<number> {
  const res = await fetch(`${nodeUrl}/blocks/height`);
  if (!res.ok) throw new Error(`Failed to fetch height: ${res.status}`);
  const data = (await res.json()) as { height: number };
  return data.height;
}

async function fetchBlockTransactions(
  nodeUrl: string,
  contractAddress: string,
  fromHeight: number,
  toHeight: number,
): Promise<BlockTransaction[]> {
  // Fetch transactions that affected our contract within the block range
  const txs: BlockTransaction[] = [];
  for (let h = fromHeight; h <= toHeight; h++) {
    const res = await fetch(`${nodeUrl}/blocks/at/${h}`);
    if (!res.ok) continue;
    const block = (await res.json()) as {
      height: number;
      timestamp: number;
      transactions: BlockTransaction[];
    };
    for (const tx of block.transactions ?? []) {
      if (tx.dApp === contractAddress && tx.type === 16) {
        tx.height = block.height;
        tx.timestamp = block.timestamp;
        txs.push(tx);
      }
    }
  }
  return txs;
}

async function fetchContractData(
  nodeUrl: string,
  contractAddress: string,
  keyPrefix: string,
): Promise<BlockDataEntry[]> {
  const encoded = encodeURIComponent(keyPrefix);
  const res = await fetch(
    `${nodeUrl}/addresses/data/${contractAddress}?matches=${encoded}.*`,
  );
  if (!res.ok) return [];
  return (await res.json()) as BlockDataEntry[];
}

/* ------------------------------------------------------------------ */
/*  State Change Parsing                                               */
/* ------------------------------------------------------------------ */

/**
 * Parse a key-value entry from on-chain state and route it to the DB.
 * Our key format: {section}_{entity}_{identifier}_{field}
 */
function parseKeyValue(
  key: string,
  value: string | number | boolean,
): { section: string; entity: string; id: string; field: string; value: typeof value } | null {
  const parts = key.split('_');
  if (parts.length < 4) return null;
  return {
    section: parts[0],
    entity: parts[1],
    id: parts[2],
    field: parts.slice(3).join('_'),
    value,
  };
}

async function processStateChange(
  db: Db,
  entry: BlockDataEntry,
  blockHeight: number,
  timestamp: number,
) {
  const parsed = parseKeyValue(entry.key, entry.value);
  if (!parsed) return;

  const { section, entity, id, field, value } = parsed;

  // Market state updates
  if (section === 'market') {
    const existing = await getMarket(db, id);
    const marketData: Record<string, unknown> = {
      id,
      updatedAtBlock: blockHeight,
      updatedAtTimestamp: timestamp,
    };

    switch (field) {
      case 'total_supplied':
        marketData.totalSupplied = String(value);
        break;
      case 'total_borrowed':
        marketData.totalBorrowed = String(value);
        break;
      case 'total_reserves':
        marketData.totalReserves = String(value);
        break;
      case 'borrow_index':
        marketData.borrowIndex = String(value);
        break;
      case 'supply_index':
        marketData.supplyIndex = String(value);
        break;
      case 'last_accrual':
        marketData.lastAccrualTimestamp = Number(value);
        break;
      case 'paused':
        marketData.paused = Boolean(value);
        break;
      default:
        return; // Unrecognised field
    }

    if (existing) {
      await upsertMarket(db, { ...existing, ...marketData } as any);
    }
  }

  // Position state updates
  if (section === 'position' && entity) {
    // Position keys: position_{marketId}_{userAddress}_{field}
    const marketId = entity;
    const userAddress = id;

    const posData: Record<string, unknown> = {
      marketId,
      userAddress,
      updatedAtBlock: blockHeight,
      updatedAtTimestamp: timestamp,
    };

    switch (field) {
      case 'supplied':
        posData.supplied = String(value);
        break;
      case 'borrow_shares':
        posData.borrowShares = String(value);
        break;
      case 'collateral_enabled':
        posData.collateralEnabled = Boolean(value);
        break;
      default:
        return;
    }

    await upsertPosition(db, posData as any);
  }

  // Oracle price updates
  if (section === 'oracle' && field === 'price') {
    await upsertOraclePrice(db, {
      assetId: id,
      price: String(value),
      updatedAtBlock: blockHeight,
      updatedAtTimestamp: timestamp,
    });
  }
}

/* ------------------------------------------------------------------ */
/*  Transaction → Event Mapping                                        */
/* ------------------------------------------------------------------ */

function txToEventType(functionName: string): string | null {
  const map: Record<string, string> = {
    deposit: 'deposit',
    withdraw: 'withdraw',
    borrow: 'borrow',
    repay: 'repay',
    liquidate: 'liquidation',
    updatePrice: 'price_update',
    addMarket: 'market_created',
    updateMarketConfig: 'config_change',
    updateRateModel: 'config_change',
  };
  return map[functionName] ?? null;
}

async function processTx(db: Db, tx: BlockTransaction) {
  const fnName = tx.call?.function;
  if (!fnName) return;

  const eventType = txToEventType(fnName);
  if (!eventType) return;

  // Extract market ID from first arg (convention: first arg is always marketId)
  const marketId = tx.call?.args?.[0]?.value as string ?? 'unknown';
  const userAddress = tx.sender;
  const amount = tx.payment?.[0]?.amount ?? 0;

  await insertEvent(db, {
    txId: tx.id,
    blockHeight: tx.height,
    timestamp: Math.floor(tx.timestamp / 1000), // block timestamp is ms
    eventType,
    marketId,
    userAddress,
    amount: String(amount),
    extraData: tx.call?.args ? JSON.stringify(tx.call.args) : null,
  });

  // Process state changes
  if (tx.stateChanges?.data) {
    for (const entry of tx.stateChanges.data) {
      await processStateChange(db, entry, tx.height, Math.floor(tx.timestamp / 1000));
    }
  }
}

/* ------------------------------------------------------------------ */
/*  Snapshot Service                                                   */
/* ------------------------------------------------------------------ */

let lastSnapshotTimestamp = 0;

async function maybeCreateSnapshots(
  db: Db,
  config: IndexerConfig,
  blockHeight: number,
  blockTimestamp: number,
) {
  if (blockTimestamp - lastSnapshotTimestamp < config.snapshotIntervalSec) return;

  const { calculateUtilization, calculateBorrowRatePerYear, calculateSupplyRatePerYear } =
    await import('dcc-lend-sdk');

  for (const marketId of config.marketIds) {
    const market = await getMarket(db, marketId);
    if (!market) continue;

    const totalSupplied = BigInt(market.totalSupplied);
    const totalBorrowed = BigInt(market.totalBorrowed);

    // These calculations use SDK functions
    const utilBps = totalSupplied > 0n
      ? calculateUtilization(totalBorrowed, totalSupplied)
      : 0n;

    await insertSnapshot(db, {
      marketId,
      totalSupplied: market.totalSupplied,
      totalBorrowed: market.totalBorrowed,
      totalReserves: market.totalReserves,
      borrowIndex: market.borrowIndex,
      supplyIndex: market.supplyIndex ?? '0',
      utilizationBps: Number(utilBps),
      borrowRateBps: 0, // Would need rate model params from chain
      supplyRateBps: 0,
      snapshotTimestamp: blockTimestamp,
      snapshotBlock: blockHeight,
    });
  }

  lastSnapshotTimestamp = blockTimestamp;
}

/* ------------------------------------------------------------------ */
/*  Main Ingestion Loop                                                */
/* ------------------------------------------------------------------ */

export async function runIngestionCycle(db: Db, config: IndexerConfig): Promise<number> {
  const state = await getIndexerState(db);
  const currentHeight = await fetchCurrentHeight(config.nodeUrl);

  if (currentHeight <= state.lastProcessedHeight) {
    return 0; // No new blocks
  }

  const fromHeight = state.lastProcessedHeight + 1;
  const toHeight = Math.min(currentHeight, fromHeight + 99); // Process max 100 blocks per cycle
  const batchSize = toHeight - fromHeight + 1;

  logger.info({ from: fromHeight, to: toHeight, batchSize }, 'Processing block range');

  const txs = await fetchBlockTransactions(
    config.nodeUrl,
    config.contractAddress,
    fromHeight,
    toHeight,
  );

  for (const tx of txs) {
    await processTx(db, tx);
  }

  // Maybe take snapshots
  const blockTimestamp = Math.floor(Date.now() / 1000);
  await maybeCreateSnapshots(db, config, toHeight, blockTimestamp);

  // Update indexer state
  await updateIndexerState(db, toHeight, blockTimestamp);

  logger.info(
    { processedBlocks: batchSize, processedTxs: txs.length, lastHeight: toHeight },
    'Ingestion cycle complete',
  );

  return batchSize;
}

/**
 * Initial sync: read full contract state and populate the database.
 */
export async function initialSync(db: Db, config: IndexerConfig): Promise<void> {
  logger.info('Starting initial sync from contract state...');

  for (const marketId of config.marketIds) {
    // Fetch all market data
    const marketEntries = await fetchContractData(
      config.nodeUrl,
      config.contractAddress,
      `market_${marketId}`,
    );

    for (const entry of marketEntries) {
      await processStateChange(db, entry, 0, Math.floor(Date.now() / 1000));
    }

    // Fetch all position data for this market
    const positionEntries = await fetchContractData(
      config.nodeUrl,
      config.contractAddress,
      `position_${marketId}`,
    );

    for (const entry of positionEntries) {
      await processStateChange(db, entry, 0, Math.floor(Date.now() / 1000));
    }

    logger.info(
      { marketId, marketEntries: marketEntries.length, positionEntries: positionEntries.length },
      'Market synced',
    );
  }

  // Fetch oracle prices
  const priceEntries = await fetchContractData(
    config.nodeUrl,
    config.contractAddress,
    'oracle_',
  );
  for (const entry of priceEntries) {
    await processStateChange(db, entry, 0, Math.floor(Date.now() / 1000));
  }

  logger.info('Initial sync complete');
}
