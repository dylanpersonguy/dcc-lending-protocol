# ADR-001: Use Isolated Markets Instead of Cross-Collateral

**Status:** Accepted  
**Date:** 2024-01-15  
**Authors:** DCC Lending Team

## Context

Lending protocols can be designed with either:
- **Isolated markets**: Each market has its own collateral/borrow pair. A user's position in one market is independent of others.
- **Cross-collateral (portfolio)**: Multiple collateral types back a pool of borrows. Risk is shared across assets.

## Decision

We adopt **isolated markets** for the MVP.

## Rationale

1. **Simpler risk modeling**: Each market's risk parameters are independent. A volatile asset only affects its own market.
2. **Easier to reason about**: Health factor calculation is per-market, not aggregate. No complex cross-asset correlation modeling needed.
3. **Safer for MVP**: A bug or misconfiguration in one market cannot cascade to others.
4. **DecentralChain constraints**: RIDE script complexity limits favor simpler per-market logic.
5. **Incremental listing**: New markets can be added without affecting existing positions.

## Consequences

- Users cannot use ETH collateral to borrow in a BTC market.
- Capital efficiency is lower than cross-collateral designs.
- Users may need to manage multiple positions across markets.
- Future upgrade path: add a "portfolio mode" contract that aggregates positions.

## Alternatives Considered

- **Compound-style shared pool**: Rejected — risk contagion concerns and RIDE complexity.
- **Aave-style isolation mode**: Partial match — our approach is effectively permanent isolation mode.
