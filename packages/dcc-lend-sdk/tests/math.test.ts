/**
 * DCC Lending Protocol — Math Primitives Tests
 *
 * Tests for integer math helpers including rounding behavior,
 * edge cases, and invariant verification.
 */

import { describe, it, expect } from 'vitest';

import {
  divDown,
  divUp,
  mulDivDown,
  mulDivUp,
  bpsMulDown,
  bpsMulUp,
  clamp,
  bigintMin,
  bigintMax,
  absDiff,
  isWithinBpsTolerance,
} from '../src/helpers/math.js';

// ─── divDown ───────────────────────────────────────────────

describe('divDown', () => {
  it('divides evenly', () => {
    expect(divDown(100n, 10n)).toBe(10n);
  });

  it('truncates remainder (rounds toward zero)', () => {
    expect(divDown(7n, 2n)).toBe(3n);
    expect(divDown(10n, 3n)).toBe(3n);
    expect(divDown(1n, 3n)).toBe(0n);
  });

  it('returns 0 for 0 numerator', () => {
    expect(divDown(0n, 100n)).toBe(0n);
  });

  it('handles large numbers', () => {
    const large = 1_000_000_000_000_000_000n;
    expect(divDown(large, 1n)).toBe(large);
    expect(divDown(large, large)).toBe(1n);
  });

  it('throws on division by zero', () => {
    expect(() => divDown(100n, 0n)).toThrow('division by zero');
  });

  it('throws on negative inputs', () => {
    expect(() => divDown(-1n, 10n)).toThrow('negative');
    expect(() => divDown(10n, -1n)).toThrow('negative');
  });
});

// ─── divUp ─────────────────────────────────────────────────

describe('divUp', () => {
  it('divides evenly (same as divDown)', () => {
    expect(divUp(100n, 10n)).toBe(10n);
  });

  it('rounds up on remainder', () => {
    expect(divUp(7n, 2n)).toBe(4n);
    expect(divUp(10n, 3n)).toBe(4n);
    expect(divUp(1n, 3n)).toBe(1n);
  });

  it('returns 0 for 0 numerator', () => {
    expect(divUp(0n, 100n)).toBe(0n);
  });

  it('handles 1/1', () => {
    expect(divUp(1n, 1n)).toBe(1n);
  });

  it('rounds up edge: 1 / large = 1', () => {
    expect(divUp(1n, 1_000_000n)).toBe(1n);
  });

  it('throws on division by zero', () => {
    expect(() => divUp(100n, 0n)).toThrow('division by zero');
  });

  it('throws on negative inputs', () => {
    expect(() => divUp(-1n, 10n)).toThrow('negative');
  });

  it('divUp >= divDown always', () => {
    for (let a = 0n; a <= 20n; a++) {
      for (let b = 1n; b <= 10n; b++) {
        expect(divUp(a, b)).toBeGreaterThanOrEqual(divDown(a, b));
      }
    }
  });
});

// ─── mulDivDown ────────────────────────────────────────────

describe('mulDivDown', () => {
  it('basic multiplication and division', () => {
    expect(mulDivDown(100n, 200n, 10n)).toBe(2000n);
  });

  it('rounds down', () => {
    expect(mulDivDown(7n, 3n, 2n)).toBe(10n); // 21/2 = 10.5 → 10
  });

  it('handles zero', () => {
    expect(mulDivDown(0n, 100n, 1n)).toBe(0n);
    expect(mulDivDown(100n, 0n, 1n)).toBe(0n);
  });

  it('preserves full precision on large intermediates', () => {
    const a = 10n ** 18n;
    const b = 10n ** 18n;
    const c = 10n ** 18n;
    expect(mulDivDown(a, b, c)).toBe(10n ** 18n);
  });

  it('throws on division by zero', () => {
    expect(() => mulDivDown(1n, 1n, 0n)).toThrow('division by zero');
  });
});

// ─── mulDivUp ──────────────────────────────────────────────

describe('mulDivUp', () => {
  it('rounds up', () => {
    expect(mulDivUp(7n, 3n, 2n)).toBe(11n); // 21/2 = 10.5 → 11
  });

  it('matches divDown when exact', () => {
    expect(mulDivUp(10n, 2n, 5n)).toBe(4n); // 20/5 = 4 exact
  });

  it('handles zero product', () => {
    expect(mulDivUp(0n, 100n, 1n)).toBe(0n);
  });

  it('mulDivUp >= mulDivDown always', () => {
    for (let a = 0n; a <= 10n; a++) {
      for (let b = 0n; b <= 10n; b++) {
        for (let c = 1n; c <= 10n; c++) {
          expect(mulDivUp(a, b, c)).toBeGreaterThanOrEqual(mulDivDown(a, b, c));
        }
      }
    }
  });
});

// ─── bpsMulDown / bpsMulUp ─────────────────────────────────

describe('bpsMulDown', () => {
  it('50% of 1000 = 500', () => {
    expect(bpsMulDown(1000n, 5000n)).toBe(500n);
  });

  it('75% of 100 = 75', () => {
    expect(bpsMulDown(100n, 7500n)).toBe(75n);
  });

  it('rounds down', () => {
    expect(bpsMulDown(3n, 3333n)).toBe(0n); // 9999/10000 = 0.9999 → 0
  });

  it('100% = identity', () => {
    expect(bpsMulDown(12345n, 10000n)).toBe(12345n);
  });

  it('0% = 0', () => {
    expect(bpsMulDown(12345n, 0n)).toBe(0n);
  });
});

describe('bpsMulUp', () => {
  it('rounds up', () => {
    expect(bpsMulUp(3n, 3333n)).toBe(1n); // 9999/10000 = 0.9999 → 1
  });

  it('100% = identity', () => {
    expect(bpsMulUp(12345n, 10000n)).toBe(12345n);
  });

  it('bpsMulUp >= bpsMulDown always', () => {
    for (let val = 0n; val <= 20n; val++) {
      for (let bps = 0n; bps <= 10000n; bps += 1000n) {
        expect(bpsMulUp(val, bps)).toBeGreaterThanOrEqual(bpsMulDown(val, bps));
      }
    }
  });
});

// ─── Utility functions ─────────────────────────────────────

describe('clamp', () => {
  it('clamps below min', () => {
    expect(clamp(5n, 10n, 20n)).toBe(10n);
  });

  it('clamps above max', () => {
    expect(clamp(25n, 10n, 20n)).toBe(20n);
  });

  it('returns value in range', () => {
    expect(clamp(15n, 10n, 20n)).toBe(15n);
  });

  it('handles min == max', () => {
    expect(clamp(5n, 10n, 10n)).toBe(10n);
  });

  it('throws if min > max', () => {
    expect(() => clamp(5n, 20n, 10n)).toThrow('min');
  });
});

describe('bigintMin / bigintMax', () => {
  it('returns minimum', () => {
    expect(bigintMin(5n, 10n)).toBe(5n);
    expect(bigintMin(10n, 5n)).toBe(5n);
    expect(bigintMin(5n, 5n)).toBe(5n);
  });

  it('returns maximum', () => {
    expect(bigintMax(5n, 10n)).toBe(10n);
    expect(bigintMax(10n, 5n)).toBe(10n);
    expect(bigintMax(5n, 5n)).toBe(5n);
  });
});

describe('absDiff', () => {
  it('positive difference', () => {
    expect(absDiff(10n, 3n)).toBe(7n);
    expect(absDiff(3n, 10n)).toBe(7n);
  });

  it('zero difference', () => {
    expect(absDiff(5n, 5n)).toBe(0n);
  });
});

describe('isWithinBpsTolerance', () => {
  it('exact match is within tolerance', () => {
    expect(isWithinBpsTolerance(100n, 100n, 100n)).toBe(true);
  });

  it('within 1% tolerance', () => {
    expect(isWithinBpsTolerance(101n, 100n, 100n)).toBe(true); // 1% of 100 = 1
  });

  it('outside 1% tolerance', () => {
    expect(isWithinBpsTolerance(102n, 100n, 100n)).toBe(false);
  });

  it('zero target requires zero actual', () => {
    expect(isWithinBpsTolerance(0n, 0n, 100n)).toBe(true);
    expect(isWithinBpsTolerance(1n, 0n, 100n)).toBe(false);
  });
});
