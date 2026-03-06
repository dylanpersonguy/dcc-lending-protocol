/**
 * DCC Lending Protocol — Price Source: Binance
 *
 * Fetches spot prices from the Binance public API.
 * No API key required for public market data.
 */

import type { FetchedPrice, PriceSourceConfig } from '../types/index.js';

const BINANCE_TICKER_URL = 'https://api.binance.com/api/v3/ticker/price';

/**
 * Fetch price from Binance for a given trading pair.
 *
 * @param config - Source configuration with symbol as Binance trading pair (e.g., 'DCCUSDT')
 * @returns Fetched price result
 */
export async function fetchBinancePrice(config: PriceSourceConfig): Promise<FetchedPrice> {
  const url = `${config.endpoint || BINANCE_TICKER_URL}?symbol=${config.symbol}`;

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

    const data = (await response.json()) as { symbol: string; price: string };
    const price = parseFloat(data.price);

    if (isNaN(price) || price <= 0) {
      return {
        sourceId: config.id,
        priceUsd: 0,
        timestamp: Date.now(),
        success: false,
        error: `Invalid price: ${data.price}`,
      };
    }

    return {
      sourceId: config.id,
      priceUsd: price,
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
