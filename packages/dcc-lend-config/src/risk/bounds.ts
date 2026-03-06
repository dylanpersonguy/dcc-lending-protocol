/**
 * DCC Lending Protocol — Risk Parameter Bounds
 *
 * These bounds are enforced both on-chain (RIDE) and off-chain (SDK/admin).
 * Any parameter update must stay within these bounds.
 */

export const RISK_BOUNDS = {
  maxLtvBps: { min: 100n, max: 9_400n },
  liquidationThresholdBps: { min: 200n, max: 9_500n },
  liquidationBonusBps: { min: 0n, max: 2_000n },
  reserveFactorBps: { min: 0n, max: 5_000n },
  closeFactorBps: { min: 2_500n, max: 10_000n },
  baseRateBps: { min: 0n, max: 5_000n },
  slope1Bps: { min: 0n, max: 20_000n },
  slope2Bps: { min: 0n, max: 100_000n },
  kinkUtilizationBps: { min: 1_000n, max: 9_900n },
} as const;

/**
 * Validate that a risk parameter update is within safe bounds.
 * Returns a descriptive error string, or null if valid.
 */
export function validateRiskParam(
  param: keyof typeof RISK_BOUNDS,
  value: bigint,
): string | null {
  const bounds = RISK_BOUNDS[param];
  if (value < bounds.min || value > bounds.max) {
    return `${param} value ${value} is out of bounds [${bounds.min}, ${bounds.max}]`;
  }
  return null;
}

/**
 * Validate that maxLTV < liquidationThreshold for a market.
 * This is a cross-field invariant that must always hold.
 */
export function validateLtvThresholdRelation(
  maxLtvBps: bigint,
  liquidationThresholdBps: bigint,
): string | null {
  if (maxLtvBps >= liquidationThresholdBps) {
    return `maxLTV (${maxLtvBps}) must be strictly less than liquidation threshold (${liquidationThresholdBps})`;
  }
  return null;
}
