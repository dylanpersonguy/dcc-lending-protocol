# ADR-005: Partial Liquidation with Close Factor

**Status:** Accepted  
**Date:** 2024-01-15  
**Authors:** DCC Lending Team

## Context

When a position's health factor drops below 1.0, it must be liquidated. Two approaches:
- **Full liquidation**: Liquidator repays entire debt and seizes all collateral. Simple but harsh.
- **Partial liquidation**: Liquidator repays a portion of debt (up to "close factor") and seizes proportional collateral. Position may survive.

## Decision

We implement **partial liquidation** with a configurable close factor per market (default: 50%).

## Mechanics

```
maxRepay = currentDebt * closeFactorBps / BPS_BASE

collateralValue = maxRepay * borrowPrice / 10^borrowDecimals
collateralSeized = collateralValue * (BPS_BASE + bonusBps) / collateralPrice * 10^collateralDecimals / BPS_BASE

// If remaining debt < MIN_DUST_AMOUNT, force full liquidation
if (currentDebt - maxRepay < MIN_DUST_AMOUNT):
    maxRepay = currentDebt  // full close
```

## Rationale

1. **User protection**: Partial liquidation may restore health, allowing the user to keep some position.
2. **Market stability**: Gradual liquidation reduces sell pressure on collateral asset.
3. **MEV mitigation**: Multiple liquidators can compete for portions rather than winner-take-all.
4. **Dust prevention**: Force-close when remaining debt is too small to be worth liquidating individually.

## Parameters

| Parameter | Default | Range |
|---|---|---|
| `closeFactorBps` | 5000 (50%) | 1000-10000 |
| `liquidationBonusBps` | 500 (5%) | 100-2000 |
| `MIN_DUST_AMOUNT` | 1000 | Fixed |

## Consequences

- Positions may require multiple liquidation transactions to fully close.
- Health factor must be rechecked after each partial liquidation.
- Liquidation bonus must be less than the gap between LTV and liquidation threshold to prevent insolvency.
- Micro-liquidation griefing prevented by dust threshold.
