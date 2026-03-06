# ADR-004: RIDE Smart Contract Architecture

**Status:** Accepted  
**Date:** 2024-01-15  
**Authors:** DCC Lending Team

## Context

DecentralChain (Waves-derived) uses RIDE smart contracts. Key constraints:
- **Script size limit**: ~32KB compiled per account.
- **No contract-to-contract calls** in base RIDE (dApp-to-dApp invoke exists but adds complexity).
- **Account-based storage**: Key-value data entries on the contract account.
- **Atomic invocations**: Each invoke is a single atomic transaction. No reentrancy.

## Decision

Use a **single lending pool contract** per deployment, with all market state stored in the same account's data entries. Markets are distinguished by key prefixes.

## Rationale

1. **Simplicity**: One contract, one address. No cross-contract call complexity.
2. **Atomicity**: All operations (deposit, withdraw, borrow, repay, liquidate) are atomic within a single invoke.
3. **Key namespacing**: DecentralChain's string-keyed storage is well-suited for `market_config_{id}_{field}` patterns.
4. **Size management**: Even with multiple markets, the script logic is shared. Only data keys scale with markets.

## Contract Structure

```
LendingPool contract account
├── Global config keys (admin, guardian, version)
├── Market config keys (per market: LTV, threshold, rate model, caps, etc.)
├── Market state keys (per market: totalSupplied, totalBorrowed, indexes, timestamps)
├── Position keys (per user-market: supplied, borrowShares, etc.)
└── Oracle keys (per asset: price, timestamp)
```

### Callable Functions

| Function | Access | Description |
|---|---|---|
| `deposit` | Any user | Supply collateral to a market |
| `withdraw` | Any user | Withdraw collateral (health check) |
| `borrow` | Any user | Borrow from a market (health + cap check) |
| `repay` | Any user | Repay borrowed amount |
| `liquidate` | Any user | Liquidate undercollateralized position |
| `updatePrice` | Oracle feeder | Update asset price |
| `addMarket` | Admin | List a new market |
| `updateMarketConfig` | Admin | Modify market risk parameters |
| `pauseMarket` | Admin/Guardian | Pause a market |
| `unpauseMarket` | Admin | Unpause a market |
| `transferAdmin` | Admin | Initiate admin transfer |
| `acceptAdmin` | Pending admin | Accept admin transfer |
| `setGuardian` | Admin | Set guardian address |

## Consequences

- All markets share a single script — any bug affects all markets.
- Script size grows with number of operations. May need to split into multiple contracts if size limit is hit.
- Migration requires deploying new contract and migrating state (no in-place upgrade in RIDE base).

## Alternatives Considered

- **One contract per market**: Simpler isolation but complicates cross-operation atomicity and admin management.
- **Proxy pattern**: Not natively supported in RIDE. Would require custom invoke routing.
- **dApp-to-dApp**: Available but adds gas cost and complexity. Reserved for future oracle/governance modules.
