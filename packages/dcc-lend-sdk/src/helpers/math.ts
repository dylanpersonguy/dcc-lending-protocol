/**
 * DCC Lending Protocol — Integer Math Primitives
 *
 * All protocol math uses integer arithmetic with explicit rounding.
 * These primitives are the lowest-level building blocks.
 *
 * SECURITY: Every function documents its rounding direction.
 * Using the wrong rounding helper is a critical bug.
 *
 * Convention:
 *   - "Down" = truncate toward zero (default integer division)
 *   - "Up"   = ceiling division (rounds away from zero for positive values)
 *
 * All inputs are expected to be non-negative bigint values.
 * Negative inputs are programming errors and will throw.
 */

/**
 * Integer division rounding DOWN (truncation).
 * This is the default behavior of bigint division in JS.
 *
 * Rounding direction: DOWN
 * Use when: computing values that should never be overstated
 *   - health factor, borrow power, max withdrawable, supply rate
 *
 * @throws if divisor is zero
 * @throws if either argument is negative
 */
export function divDown(numerator: bigint, denominator: bigint): bigint {
  if (denominator === 0n) {
    throw new Error('divDown: division by zero');
  }
  if (numerator < 0n || denominator < 0n) {
    throw new Error('divDown: negative inputs not supported');
  }
  return numerator / denominator;
}

/**
 * Integer division rounding UP (ceiling).
 * Formula: (a + b - 1) / b
 *
 * Rounding direction: UP
 * Use when: computing values that should never be understated
 *   - current debt, interest accrued, required collateral
 *
 * SECURITY: This ensures debt is never understated and the protocol
 * is always made whole. Using divDown for debt would allow micro-gains
 * through rounding over many transactions.
 *
 * @throws if divisor is zero
 * @throws if either argument is negative
 */
export function divUp(numerator: bigint, denominator: bigint): bigint {
  if (denominator === 0n) {
    throw new Error('divUp: division by zero');
  }
  if (numerator < 0n || denominator < 0n) {
    throw new Error('divUp: negative inputs not supported');
  }
  if (numerator === 0n) {
    return 0n;
  }
  return (numerator + denominator - 1n) / denominator;
}

/**
 * Multiply then divide, rounding DOWN.
 * Performs: (a * b) / c with full intermediate precision.
 *
 * Rounding direction: DOWN
 *
 * SECURITY: bigint multiplication never overflows in JavaScript,
 * unlike fixed-width integer types in other languages.
 */
export function mulDivDown(a: bigint, b: bigint, c: bigint): bigint {
  if (c === 0n) {
    throw new Error('mulDivDown: division by zero');
  }
  if (a < 0n || b < 0n || c < 0n) {
    throw new Error('mulDivDown: negative inputs not supported');
  }
  return (a * b) / c;
}

/**
 * Multiply then divide, rounding UP.
 * Performs: ceil(a * b / c) with full intermediate precision.
 *
 * Rounding direction: UP
 */
export function mulDivUp(a: bigint, b: bigint, c: bigint): bigint {
  if (c === 0n) {
    throw new Error('mulDivUp: division by zero');
  }
  if (a < 0n || b < 0n || c < 0n) {
    throw new Error('mulDivUp: negative inputs not supported');
  }
  const product = a * b;
  if (product === 0n) {
    return 0n;
  }
  return (product + c - 1n) / c;
}

/**
 * Basis-point multiplication, rounding DOWN.
 * Computes: value * bps / 10000
 *
 * Rounding direction: DOWN
 * Use when: applying a percentage that should not overstate the result
 */
export function bpsMulDown(value: bigint, bps: bigint): bigint {
  return mulDivDown(value, bps, 10_000n);
}

/**
 * Basis-point multiplication, rounding UP.
 * Computes: ceil(value * bps / 10000)
 *
 * Rounding direction: UP
 * Use when: applying a percentage that should not understate the result
 */
export function bpsMulUp(value: bigint, bps: bigint): bigint {
  return mulDivUp(value, bps, 10_000n);
}

/**
 * Clamp a value to [min, max] range.
 */
export function clamp(value: bigint, min: bigint, max: bigint): bigint {
  if (min > max) {
    throw new Error(`clamp: min (${min}) > max (${max})`);
  }
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

/**
 * Return the minimum of two bigint values.
 */
export function bigintMin(a: bigint, b: bigint): bigint {
  return a < b ? a : b;
}

/**
 * Return the maximum of two bigint values.
 */
export function bigintMax(a: bigint, b: bigint): bigint {
  return a > b ? a : b;
}

/**
 * Absolute difference between two bigint values.
 * Always returns a non-negative value.
 */
export function absDiff(a: bigint, b: bigint): bigint {
  return a > b ? a - b : b - a;
}

/**
 * Check if a value is within a basis-point tolerance of a target.
 * Returns true if |actual - target| <= target * toleranceBps / 10000
 */
export function isWithinBpsTolerance(
  actual: bigint,
  target: bigint,
  toleranceBps: bigint,
): boolean {
  if (target === 0n) {
    return actual === 0n;
  }
  const maxDeviation = bpsMulUp(target, toleranceBps);
  return absDiff(actual, target) <= maxDeviation;
}
