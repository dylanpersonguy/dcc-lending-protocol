/**
 * DCC Lending Protocol — Price Source Router
 *
 * Routes price requests to the appropriate source fetcher.
 * Supports fallback: tries sources in priority order.
 */

import type { FetchedPrice, PriceSourceConfig } from '../types/index.js';
import { fetchBinancePrice } from './binance.js';
import { fetchCoinGeckoPrice } from './coingecko.js';

const sourceHandlers: Record<string, (config: PriceSourceConfig) => Promise<FetchedPrice>> = {
  binance: fetchBinancePrice,
  coingecko: fetchCoinGeckoPrice,
};

/**
 * Fetch price using a specific source configuration.
 */
export async function fetchPrice(config: PriceSourceConfig): Promise<FetchedPrice> {
  const handler = sourceHandlers[config.type];
  if (!handler) {
    return {
      sourceId: config.id,
      priceUsd: 0,
      timestamp: Date.now(),
      success: false,
      error: `Unknown source type: ${config.type}`,
    };
  }
  return handler(config);
}

/**
 * Fetch price with fallback across multiple sources.
 * Tries each source in order until one succeeds.
 *
 * @param sources - Array of source configs in priority order
 * @returns First successful price, or the last failure
 */
export async function fetchPriceWithFallback(
  sources: PriceSourceConfig[],
): Promise<FetchedPrice> {
  let lastResult: FetchedPrice | null = null;

  for (const source of sources) {
    const result = await fetchPrice(source);
    if (result.success) {
      return result;
    }
    lastResult = result;
  }

  return (
    lastResult ?? {
      sourceId: 'none',
      priceUsd: 0,
      timestamp: Date.now(),
      success: false,
      error: 'No price sources configured',
    }
  );
}

export { fetchBinancePrice } from './binance.js';
export { fetchCoinGeckoPrice } from './coingecko.js';
