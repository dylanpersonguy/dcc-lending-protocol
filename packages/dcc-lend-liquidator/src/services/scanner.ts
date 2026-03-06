/**
 * DCC Lending Protocol — Liquidator: Chain Scanner
 *
 * Scans on-chain state for active markets and positions.
 * Identifies positions that are eligible for liquidation.
 */

import pino from 'pino';
import type { MarketInfo, PositionInfo, EvaluatedPosition } from '../types/index.js';

const logger = pino({ name: 'liquidator-scanner' });

/**
 * Fetch market info from the lending pool contract.
 */
export async function fetchMarketInfo(
  nodeUrl: string,
  contractAddress: string,
  marketId: string,
): Promise<MarketInfo | null> {
  try {
    const prefix = `market_config_${marketId}_`;
    const statePrefix = `market_state_${marketId}_`;

    const response = await fetch(
      `${nodeUrl}/addresses/data/${contractAddress}?matches=${encodeURIComponent(
        `(${prefix}|${statePrefix}).*`,
      )}`,
    );

    if (!response.ok) {
      logger.error({ marketId, status: response.status }, 'Failed to fetch market info');
      return null;
    }

    const entries = (await response.json()) as Array<{
      key: string;
      type: string;
      value: number | string | boolean;
    }>;

    const get = (suffix: string, def: number | string | boolean = 0): number | string | boolean => {
      const configEntry = entries.find(
        (e) => e.key === `${prefix}${suffix}` || e.key === `${statePrefix}${suffix}`,
      );
      return configEntry?.value ?? def;
    };

    return {
      marketId,
      collateralAsset: String(get('collateralAsset', '')),
      borrowAsset: String(get('borrowAsset', '')),
      collateralDecimals: Number(get('collateralDecimals', 8)),
      borrowDecimals: Number(get('borrowDecimals', 8)),
      maxLtvBps: BigInt(Number(get('maxLtvBps', 7000))),
      liquidationThresholdBps: BigInt(Number(get('liquidationThresholdBps', 8000))),
      liquidationBonusBps: BigInt(Number(get('liquidationBonusBps', 500))),
      closeFactorBps: BigInt(Number(get('closeFactorBps', 5000))),
      totalSupplied: BigInt(Number(get('totalSupplied', 0))),
      totalBorrowed: BigInt(Number(get('totalBorrowed', 0))),
      borrowIndex: BigInt(Number(get('borrowIndex', 1_000_000_000_000_000_000))),
      isActive: Boolean(get('isActive', false)),
      isPaused: Boolean(get('isPaused', false)),
    };
  } catch (err) {
    logger.error(
      { marketId, error: err instanceof Error ? err.message : String(err) },
      'Error fetching market info',
    );
    return null;
  }
}

/**
 * Scan for all positions in a market by reading position keys.
 *
 * NOTE: In production, the indexer service would maintain a list of
 * active positions, making this much more efficient. Here we scan
 * chain state directly as a fallback.
 */
export async function scanPositions(
  nodeUrl: string,
  contractAddress: string,
  marketId: string,
): Promise<PositionInfo[]> {
  try {
    const prefix = `position_${marketId}_`;

    const response = await fetch(
      `${nodeUrl}/addresses/data/${contractAddress}?matches=${encodeURIComponent(`${prefix}.*`)}`,
    );

    if (!response.ok) return [];

    const entries = (await response.json()) as Array<{
      key: string;
      type: string;
      value: number | boolean;
    }>;

    // Group entries by user address
    const userMap = new Map<
      string,
      { supplied: bigint; borrowShares: bigint; collateralEnabled: boolean }
    >();

    for (const entry of entries) {
      // Key format: position_{marketId}_{userAddress}_{field}
      const parts = entry.key.split('_');
      // parts: ['position', marketId, userAddress, field]
      if (parts.length < 4) continue;

      const user = parts[2];
      const field = parts.slice(3).join('_');

      if (!userMap.has(user)) {
        userMap.set(user, { supplied: 0n, borrowShares: 0n, collateralEnabled: false });
      }

      const pos = userMap.get(user)!;

      switch (field) {
        case 'supplied':
          pos.supplied = BigInt(Number(entry.value));
          break;
        case 'borrowShares':
          pos.borrowShares = BigInt(Number(entry.value));
          break;
        case 'collateralEnabled':
          pos.collateralEnabled = Boolean(entry.value);
          break;
      }
    }

    // Filter to positions with active borrows
    const positions: PositionInfo[] = [];
    for (const [user, pos] of userMap) {
      if (pos.borrowShares > 0n) {
        positions.push({
          user,
          marketId,
          supplied: pos.supplied,
          borrowShares: pos.borrowShares,
          collateralEnabled: pos.collateralEnabled,
        });
      }
    }

    logger.info({ marketId, positionCount: positions.length }, 'Scanned positions');
    return positions;
  } catch (err) {
    logger.error(
      { marketId, error: err instanceof Error ? err.message : String(err) },
      'Error scanning positions',
    );
    return [];
  }
}

/**
 * Read asset price from on-chain oracle state.
 */
export async function readOraclePrice(
  nodeUrl: string,
  contractAddress: string,
  assetId: string,
): Promise<bigint> {
  try {
    const key = `oracle_price_${assetId}`;
    const response = await fetch(`${nodeUrl}/addresses/data/${contractAddress}/${key}`);

    if (!response.ok) return 0n;

    const entry = (await response.json()) as { key: string; type: string; value: number };
    return BigInt(entry.value ?? 0);
  } catch {
    return 0n;
  }
}
