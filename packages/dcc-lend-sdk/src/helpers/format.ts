/**
 * DCC Lending Protocol — Formatting & Parsing Helpers
 *
 * Utilities for displaying protocol values in human-readable form
 * and parsing user input back to protocol types.
 */

import { BPS_BASE } from 'dcc-lend-config';

/**
 * Format a basis-point value as a percentage string.
 * Example: 7500n → "75.00%"
 */
export function formatBps(bps: bigint, decimalPlaces = 2): string {
  const whole = bps / 100n;
  const frac = bps % 100n;
  const fracStr = frac.toString().padStart(2, '0');

  if (decimalPlaces === 0) {
    return `${whole}%`;
  }

  return `${whole}.${fracStr.slice(0, decimalPlaces)}%`;
}

/**
 * Format an asset amount with decimals.
 * Example: 1_500_000n with 6 decimals → "1.500000"
 */
export function formatAssetAmount(amount: bigint, decimals: number): string {
  if (decimals === 0) {
    return amount.toString();
  }

  const divisor = 10n ** BigInt(decimals);
  const whole = amount / divisor;
  const frac = amount % divisor;
  const fracStr = frac.toString().padStart(decimals, '0');

  return `${whole}.${fracStr}`;
}

/**
 * Format an asset amount with decimals, trimming trailing zeros.
 * Example: 1_500_000n with 6 decimals → "1.5"
 */
export function formatAssetAmountTrimmed(amount: bigint, decimals: number): string {
  const full = formatAssetAmount(amount, decimals);
  if (!full.includes('.')) return full;

  // Trim trailing zeros after decimal point
  const trimmed = full.replace(/\.?0+$/, '');
  return trimmed || '0';
}

/**
 * Parse a decimal string into a bigint asset amount.
 * Example: "1.5" with 6 decimals → 1_500_000n
 *
 * @throws if the string has more decimal places than the asset supports
 */
export function parseAssetAmount(value: string, decimals: number): bigint {
  const trimmed = value.trim();
  if (trimmed === '' || trimmed === '.') {
    throw new Error('parseAssetAmount: empty or invalid input');
  }

  const parts = trimmed.split('.');
  if (parts.length > 2) {
    throw new Error('parseAssetAmount: multiple decimal points');
  }

  const wholePart = parts[0] ?? '0';
  const fracPart = parts[1] ?? '';

  if (fracPart.length > decimals) {
    throw new Error(
      `parseAssetAmount: too many decimal places (got ${fracPart.length}, max ${decimals})`,
    );
  }

  const paddedFrac = fracPart.padEnd(decimals, '0');
  const combined = wholePart + paddedFrac;

  return BigInt(combined);
}

/**
 * Format a health factor for display.
 * Health factor is in BPS_BASE scale (10000 = 1.0).
 *
 * Examples:
 *   15000n → "1.50"
 *   10000n → "1.00"
 *    8500n → "0.85"
 */
export function formatHealthFactor(hf: bigint, maxDisplay = 99.99): string {
  if (hf >= BigInt(Math.floor(maxDisplay * 10000))) {
    return `>${maxDisplay}`;
  }

  const whole = hf / BPS_BASE;
  const frac = ((hf % BPS_BASE) * 100n) / BPS_BASE;
  return `${whole}.${frac.toString().padStart(2, '0')}`;
}

/**
 * Format a USD value.
 * Prices are in base units with priceDecimals.
 * Example: 1_234_567n with 6 decimals → "$1.23"
 */
export function formatUsd(value: bigint, priceDecimals: number, displayDecimals = 2): string {
  const str = formatAssetAmount(value, priceDecimals);
  const num = parseFloat(str);
  return `$${num.toFixed(displayDecimals)}`;
}

/**
 * Abbreviate large numbers.
 * Examples: 1_500_000 → "1.5M", 2_300 → "2.3K"
 */
export function abbreviateNumber(value: number): string {
  if (value >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(1)}B`;
  }
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1)}K`;
  }
  return value.toFixed(2);
}
