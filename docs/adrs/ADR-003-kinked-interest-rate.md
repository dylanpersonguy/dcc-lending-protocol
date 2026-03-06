# ADR-003: Kinked Interest Rate Model

**Status:** Accepted  
**Date:** 2024-01-15  
**Authors:** DCC Lending Team

## Context

Interest rate models determine borrowing costs and supply yields. Common models:
- **Linear**: Rate increases linearly with utilization. Simple but doesn't discourage extreme utilization.
- **Kinked (two-slope)**: Low slope below a "kink" utilization, steep slope above. Discourages over-utilization.
- **Adaptive/PID**: Rate adapts over time to target utilization. Complex, harder to reason about.

## Decision

We use a **kinked (two-slope) interest rate model**, matching the Compound/Aave V2 approach.

## Formula

```
if utilization <= kink:
    borrowRate = baseRate + (utilization * slope1 / BPS_BASE)
else:
    borrowRate = baseRate + (kink * slope1 / BPS_BASE)
                 + ((utilization - kink) * slope2 / BPS_BASE)
```

Where:
- `utilization = totalBorrowed * BPS_BASE / totalSupplied` (in BPS)
- `baseRate`, `slope1`, `slope2` are annual rates in BPS
- `kink` is the target utilization in BPS (e.g., 8000 = 80%)

## Rationale

1. **Proven model**: Battle-tested in Compound, Aave, and dozens of forks.
2. **Intuitive for governance**: Four parameters (base, kink, slope1, slope2) with clear economic meaning.
3. **Capital efficiency**: Steep slope2 above kink pushes utilization toward the optimal range.
4. **Simple to implement**: Fits RIDE's integer math constraints easily.

## Parameters (Example: DCC-USDN Market)

| Parameter | Value | Meaning |
|---|---|---|
| baseRate | 200 | 2% base annual rate |
| kink | 8000 | Target 80% utilization |
| slope1 | 400 | +4% rate at kink |
| slope2 | 7500 | +75% rate from kink to 100% |

At 80% utilization: rate = 2% + 4% = 6%  
At 100% utilization: rate = 2% + 4% + 15% = 21%

## Consequences

- Rate spikes are predictable and auditable.
- No adaptive behavior — admin must manually adjust parameters if market conditions change.
- Future: can add adaptive model as an alternative (ADR to follow).
