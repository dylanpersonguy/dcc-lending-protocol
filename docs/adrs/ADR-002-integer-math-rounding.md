# ADR-002: Integer-Only Math with Explicit Rounding

**Status:** Accepted  
**Date:** 2024-01-15  
**Authors:** DCC Lending Team

## Context

Financial math in smart contracts requires precise arithmetic. Floating-point is unavailable in RIDE and unsafe in financial contexts. Two approaches exist:
- **Fixed-point with explicit rounding**: All values are integers scaled by a known base. Every division specifies UP or DOWN.
- **Library-based decimal**: Use a decimal library that handles precision internally.

## Decision

All protocol math uses **native bigint** with explicit rounding direction at every division.

## Conventions

| Parameter | Scale | Constant |
|---|---|---|
| Basis points (LTV, rates, etc.) | 10,000 = 100% | `BPS_BASE` |
| Indexes (borrow, supply) | 10^18 = 1.0 | `INDEX_PRECISION` |
| Prices | 10^8 = $1.00 | `PRICE_PRECISION` |
| Asset amounts | 10^decimals | Per-asset |

### Rounding Policy

| Calculation | Direction | Rationale |
|---|---|---|
| Health factor | DOWN | Never overstate user's health |
| Interest rate | DOWN | Protocol charges ≤ theoretical rate |
| Borrow power | DOWN | User cannot borrow more than safe |
| Current debt | UP | User owes ≥ theoretical amount |
| Interest accrued | UP | Protocol collects ≥ theoretical interest |
| Required collateral | UP | User must keep ≥ minimum collateral |
| Collateral seized (liquidation) | DOWN | Liquidator receives ≤ fair amount |
| Supply rate | DOWN | Protocol never promises more than earned |

**Rule**: When in doubt, round in the protocol's favor.

## Rationale

1. **No hidden precision loss**: Every operation's rounding is explicit and auditable.
2. **RIDE compatibility**: RIDE's integer math maps directly — no library needed.
3. **Security**: Rounding exploits are a common DeFi attack vector. Explicit policy prevents accidental favorable rounding.
4. **Off-chain parity**: TypeScript `bigint` matches RIDE's integer semantics exactly.

## Consequences

- Every division requires choosing `divDown` or `divUp`. More verbose code.
- Developers must understand the rounding policy before modifying math.
- Off-chain display formatters needed to convert bigint to human-readable.
- Test suite must verify rounding direction for every calculation.
