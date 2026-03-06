/**
 * DCC Lending Protocol — Price Source: CoinGecko
 *
 * Fetches prices from the CoinGecko public API.
 * Free tier has rate limits (10-30 req/min).
 */

import type { FetchedPrice, PriceSourceConfig } from '../types/index.js';

const COINGECKO_SIMPLE_URL = 'https://api.coingecko.com/api/v3/simple/price';

/**
 * Fetch price from CoinGecko for a given coin ID.
 *
 * @param config - Source configuration with symbol as CoinGecko coin ID (e.g., 'waves')
 * @returns Fetched price result
 */
export async function fetchCoinGeckoPrice(config: PriceSourceConfig): Promise<FetchedPrice> {
  const url = `${config.endpoint || COINGECKO_SIMPLE_URL}?ids=${config.symbol}&vs_currencies=usd`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), config.timeoutMs);

    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (!response.ok) {
      return {
        sourceId: config.id,
        priceUsd: 0,
        timestamp: Date.now(),
        success: false,
        error: `HTTP ${response.status}: ${response.statusText}`,
      };
    }

    const data = (await response.json()) as Record<string, { usd: number }>;
    const coinData = data[config.symbol];

    if (!coinData || typeof coinData.usd !== 'number' || coinData.usd <= 0) {
      return {
        sourceId: config.id,
        priceUsd: 0,
        timestamp: Date.now(),
        success: false,
        error: `Invalid price data for ${config.symbol}`,
      };
    }

    return {
      sourceId: config.id,
      priceUsd: coinData.usd,
      timestamp: Date.now(),
      success: true,
    };
  } catch (err) {
    return {
      sourceId: config.id,
      priceUsd: 0,
      timestamp: Date.now(),
      success: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
