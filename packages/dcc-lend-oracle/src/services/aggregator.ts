/**
 * DCC Lending Protocol — Oracle Price Aggregator Service
 *
 * Core service that:
 * 1. Fetches prices from configured sources
 * 2. Validates against deviation thresholds
 * 3. Decides whether to push on-chain updates
 * 4. Broadcasts price update transactions
 */

import pino from 'pino';

import type {
  AssetOracleConfig,
  FetchedPrice,
  OnChainPriceState,
  OracleConfig,
  PriceUpdateDecision,
} from '../types/index.js';
import { fetchPriceWithFallback } from '../sources/index.js';

const logger = pino({ name: 'oracle-aggregator' });

/**
 * Convert a floating-point USD price to on-chain integer representation.
 *
 * On-chain: price = priceUsd * 10^priceDecimals
 *
 * @param priceUsd - Price in USD (floating point)
 * @param priceDecimals - Number of decimals for on-chain storage
 * @returns Price as bigint for on-chain storage
 */
export function priceToOnChain(priceUsd: number, priceDecimals: number): bigint {
  const factor = 10 ** priceDecimals;
  // Use Math.round to avoid floating-point truncation issues
  return BigInt(Math.round(priceUsd * factor));
}

/**
 * Calculate deviation between two prices in basis points.
 *
 * deviation = |newPrice - oldPrice| * 10000 / oldPrice
 */
export function calculateDeviationBps(oldPrice: bigint, newPrice: bigint): number {
  if (oldPrice === 0n) return 10000; // Max deviation if no old price
  const diff = newPrice > oldPrice ? newPrice - oldPrice : oldPrice - newPrice;
  return Number((diff * 10000n) / oldPrice);
}

/**
 * Decide whether a price update should be pushed on-chain.
 *
 * Update triggers:
 * 1. No existing on-chain price (first publication)
 * 2. On-chain price is stale (exceeded maxStaleness)
 * 3. Price deviation exceeds threshold
 *
 * Update blockers:
 * 1. Single-update deviation exceeds circuit breaker (possible manipulation)
 */
export function shouldUpdatePrice(
  asset: AssetOracleConfig,
  fetched: FetchedPrice,
  onChain: OnChainPriceState | null,
): PriceUpdateDecision {
  const newPrice = priceToOnChain(fetched.priceUsd, asset.priceDecimals);

  // No on-chain price exists — first publication
  if (!onChain || onChain.price === 0n) {
    return {
      assetId: asset.assetId,
      shouldUpdate: true,
      reason: 'first_publication',
      newPrice,
      oldPrice: 0n,
      deviationBps: 0,
    };
  }

  const deviationBps = calculateDeviationBps(onChain.price, newPrice);
  const nowSeconds = Math.floor(Date.now() / 1000);
  const age = nowSeconds - onChain.timestamp;

  // Circuit breaker: reject if deviation is too large (possible manipulation)
  if (deviationBps > asset.maxDeviationBps) {
    logger.warn(
      {
        assetId: asset.assetId,
        deviationBps,
        maxDeviationBps: asset.maxDeviationBps,
        oldPrice: onChain.price.toString(),
        newPrice: newPrice.toString(),
      },
      'Circuit breaker: price deviation too large, skipping update',
    );
    return {
      assetId: asset.assetId,
      shouldUpdate: false,
      reason: 'circuit_breaker',
      newPrice,
      oldPrice: onChain.price,
      deviationBps,
    };
  }

  // Staleness check: force update if price is stale
  if (age >= asset.maxStalenessSeconds) {
    return {
      assetId: asset.assetId,
      shouldUpdate: true,
      reason: 'stale',
      newPrice,
      oldPrice: onChain.price,
      deviationBps,
    };
  }

  // Deviation check: update if price moved enough
  if (deviationBps >= asset.deviationThresholdBps) {
    return {
      assetId: asset.assetId,
      shouldUpdate: true,
      reason: 'deviation',
      newPrice,
      oldPrice: onChain.price,
      deviationBps,
    };
  }

  // No update needed
  return {
    assetId: asset.assetId,
    shouldUpdate: false,
    reason: 'no_change',
    newPrice,
    oldPrice: onChain.price,
    deviationBps,
  };
}

/**
 * Read current on-chain price state for an asset.
 *
 * NOTE: In production, this reads from the DecentralChain node.
 * Stubbed here — will be implemented with the actual node SDK.
 */
export async function readOnChainPrice(
  nodeUrl: string,
  contractAddress: string,
  assetId: string,
): Promise<OnChainPriceState | null> {
  try {
    const priceKey = `oracle_price_${assetId}`;
    const tsKey = `oracle_timestamp_${assetId}`;

    const response = await fetch(
      `${nodeUrl}/addresses/data/${contractAddress}?key=${priceKey}&key=${tsKey}`,
    );

    if (!response.ok) return null;

    const entries = (await response.json()) as Array<{
      key: string;
      type: string;
      value: number;
    }>;

    const priceEntry = entries.find((e) => e.key === priceKey);
    const tsEntry = entries.find((e) => e.key === tsKey);

    if (!priceEntry) return null;

    return {
      assetId,
      price: BigInt(priceEntry.value ?? 0),
      timestamp: Number(tsEntry?.value ?? 0),
    };
  } catch {
    return null;
  }
}

/**
 * Broadcast a price update transaction to the chain.
 *
 * NOTE: In production, uses the DecentralChain SDK to sign and broadcast.
 * Stubbed here for now.
 */
export async function broadcastPriceUpdate(
  config: OracleConfig,
  assetId: string,
  price: bigint,
): Promise<{ success: boolean; txId?: string; error?: string }> {
  logger.info(
    { assetId, price: price.toString(), contract: config.contractAddress },
    'Broadcasting price update',
  );

  // In production:
  // const tx = invokeScript({
  //   dApp: config.contractAddress,
  //   call: {
  //     function: 'updatePrice',
  //     args: [
  //       { type: 'string', value: assetId },
  //       { type: 'integer', value: Number(price) },
  //     ],
  //   },
  //   chainId: config.chainId,
  //   fee: config.txFee,
  // }, config.feederSeed);
  // const result = await broadcast(tx, config.nodeUrl);
  // return { success: true, txId: result.id };

  return { success: true, txId: 'stub-tx-id' };
}

/**
 * Run one cycle of the oracle publisher:
 * For each configured asset, fetch price → decide → broadcast if needed.
 */
export async function runOracleCycle(config: OracleConfig): Promise<void> {
  for (const asset of config.assets) {
    try {
      // 1. Fetch price from sources (with fallback)
      const fetched = await fetchPriceWithFallback(asset.sources);

      if (!fetched.success) {
        logger.error(
          { assetId: asset.assetId, error: fetched.error },
          'All price sources failed',
        );
        continue;
      }

      // 2. Read current on-chain state
      const onChain = await readOnChainPrice(
        config.nodeUrl,
        config.contractAddress,
        asset.assetId,
      );

      // 3. Decide whether to update
      const decision = shouldUpdatePrice(asset, fetched, onChain);

      if (!decision.shouldUpdate) {
        logger.debug(
          { assetId: asset.assetId, reason: decision.reason, deviationBps: decision.deviationBps },
          'Price update not needed',
        );
        continue;
      }

      // 4. Broadcast update
      logger.info(
        {
          assetId: asset.assetId,
          reason: decision.reason,
          oldPrice: decision.oldPrice.toString(),
          newPrice: decision.newPrice.toString(),
          deviationBps: decision.deviationBps,
        },
        'Publishing price update',
      );

      const result = await broadcastPriceUpdate(config, asset.assetId, decision.newPrice);

      if (result.success) {
        logger.info({ assetId: asset.assetId, txId: result.txId }, 'Price update broadcast');
      } else {
        logger.error({ assetId: asset.assetId, error: result.error }, 'Price update failed');
      }
    } catch (err) {
      logger.error(
        { assetId: asset.assetId, error: err instanceof Error ? err.message : String(err) },
        'Oracle cycle error for asset',
      );
    }
  }
}
