# DCC Lending Protocol — Threat Model & Security Considerations

> Living document. Updated as new attack surfaces are identified.

---

## 1. Trust Assumptions

| Actor | Trust Level | Notes |
|---|---|---|
| **Admin** | High | Multi-sig recommended. Controls market listing, risk params, pause/unpause. |
| **Guardian** | Medium | Can only pause markets, cannot modify parameters or unpause. |
| **Oracle Feeder** | Medium | Single-source per asset initially. Liveness + freshness checks mitigate stale data. |
| **Liquidator** | None | Permissionless. Economically incentivized via bonus. Protocol validates all math on-chain. |
| **User** | None | All inputs validated on-chain. No trust required. |

---

## 2. Attack Surface Matrix

### 2.1 Smart Contract (RIDE)

| Threat | Severity | Mitigation |
|---|---|---|
| **Reentrancy** | Low | RIDE is non-reentrant by design — each invocation is atomic. |
| **Integer overflow** | Critical | RIDE BigInt has no overflow. All off-chain math uses native JS `bigint`. |
| **Rounding exploitation** | High | Strict rounding policy: DOWN for health/rates/power, UP for debt/interest/required collateral. Protocol always rounds in its own favor. |
| **Price manipulation** | Critical | Oracle freshness check (`maxStaleness`). Admin-curated oracle sources. Future: multi-source median. |
| **Flash loan attack** | N/A | DecentralChain has no native flash loans. No composability with flash-loan-like primitives. |
| **Dust position griefing** | Medium | `MIN_DUST_AMOUNT` enforced. Liquidations force-close positions below dust threshold. |
| **Storage spam** | Medium | DecentralChain charges per-key storage fees. Market listing is admin-gated. |
| **Unauthorized admin actions** | High | Role-based access: admin, guardian, pendingAdmin. Two-step admin transfer. |
| **Interest accrual manipulation** | Medium | Accrual is timestamp-based. DecentralChain blocks are ~60s. Manipulation window is bounded. |

### 2.2 Oracle

| Threat | Severity | Mitigation |
|---|---|---|
| **Stale price** | Critical | `maxStaleness` per asset (default 300s). Borrow/withdraw revert if oracle stale. |
| **Oracle front-running** | Medium | Liquidators cannot front-run price updates (no mempool visibility on DecentralChain). |
| **Oracle key compromise** | Critical | Oracle feeder key should be separate from admin. Key rotation via admin. Future: threshold signatures. |
| **Price deviation attack** | High | Future: `maxDeviation` check between consecutive updates. Currently mitigated by admin-curated oracle. |

### 2.3 Liquidation

| Threat | Severity | Mitigation |
|---|---|---|
| **Partial liquidation drain** | Medium | Close factor limits single liquidation size. Dust check prevents leaving tiny remnants. |
| **Cascading liquidations** | High | Conservative LTV/threshold gap provides buffer. Monitoring alerts (future). |
| **Liquidator collusion** | Low | Liquidations are permissionless — any participant can compete. Bonus is protocol-defined. |
| **Bad debt socialization** | Critical | If collateral < debt after liquidation, bad debt remains. Future: insurance fund or socialization across suppliers. |

### 2.4 Off-chain Services

| Threat | Severity | Mitigation |
|---|---|---|
| **Liquidator bot downtime** | High | Multiple independent liquidator instances recommended. |
| **Oracle publisher downtime** | Critical | Circuit breaker: all borrows/withdrawals pause if price is stale. |
| **Indexer data inconsistency** | Low | Indexer is read-only. Users can verify on-chain state directly. |
| **Private key exposure** | Critical | `.env` secrets, hardware wallets for production. CI/CD uses encrypted secrets. |

---

## 3. Invariants (Must Always Hold)

These invariants are tested in unit tests and should be verified in integration/E2E tests:

1. `totalSupplied >= totalBorrowed` for each market
2. `borrowIndex >= INDEX_PRECISION` (1e18, monotonically increasing)
3. `healthFactor >= BPS_BASE` after any user-initiated action (deposit, withdraw, borrow, repay)
4. Liquidation must improve health factor (or fully close position)
5. `utilization <= BPS_BASE` (100%)
6. `reserveFactor <= BPS_BASE`
7. `maxLtvBps < liquidationThresholdBps <= BPS_BASE`
8. `closeFactor <= BPS_BASE`
9. No action changes another user's position
10. Supply rate ≤ borrow rate (reserve factor captures the spread)
11. Accrual never decreases indexes or timestamps
12. Collateral seizure is capped at available supply
13. Borrow amount is capped at borrow cap
14. Oracle price must be positive and not stale for borrow/withdraw/liquidate
15. Only admin can modify risk parameters
16. Only admin or guardian can pause a market

---

## 4. Known Limitations (MVP)

| Limitation | Impact | Future Fix |
|---|---|---|
| Single oracle source per asset | Oracle failure = market freeze | Multi-source median with fallback |
| No insurance fund | Bad debt not socialized | Reserve accumulation → insurance module |
| No governance | Admin is centralized | On-chain governance module |
| No leverage loops | Limited capital efficiency | Integrate with DEX for one-click leverage |
| No cross-market collateral | Each market is isolated | Portfolio-margin mode |
| No variable close factor | May be suboptimal for different debt sizes | Dynamic close factor based on health |
| 60-second block time | Interest accrual granularity | Inherent to DecentralChain |
| No borrowing incentives | May not attract borrowers | Token rewards module |

---

## 5. Operational Security Checklist

### Deployment

- [ ] Admin wallet is multi-sig (2-of-3 minimum)
- [ ] Guardian wallet is separate from admin
- [ ] Oracle feeder wallet has only data-transaction permissions
- [ ] All contract addresses verified post-deploy
- [ ] Initial oracle prices published before market activation
- [ ] Market initially paused — activate only after full validation
- [ ] Risk parameters reviewed against bounds in `risk/bounds.ts`

### Monitoring

- [ ] Oracle staleness alerts (if no update in `maxStaleness / 2`)
- [ ] Utilization alerts (warn at 80%, critical at 95%)
- [ ] Health factor distribution monitoring
- [ ] Liquidation success rate tracking
- [ ] Total supply / total borrow divergence alerts
- [ ] Contract balance reconciliation (on-chain vs. expected)

### Incident Response

- [ ] Guardian can pause any market immediately
- [ ] Admin can pause globally
- [ ] Documented escalation path: Guardian pause → Admin investigate → Fix or unpause
- [ ] Hot wallet key rotation procedure documented
- [ ] Oracle failover procedure documented

### Key Management

- [ ] Production keys stored in hardware wallet or HSM
- [ ] CI/CD uses ephemeral keys or encrypted vault
- [ ] Key rotation schedule: quarterly minimum
- [ ] Revoked keys cannot be re-used (pending admin pattern)

---

## 6. Emergency Pause Plan

### Trigger Conditions

Any of the following should trigger an immediate pause:

1. Oracle price diverges >10% from external reference
2. Unexplained change in total supply or total borrow
3. Health factor distribution shifts dramatically
4. Liquidation bot reports repeated failures
5. Suspected key compromise
6. Smart contract bug discovered

### Pause Procedure

```
1. Guardian sends pause transaction: invoke(lendingPool, "pauseMarket", [marketId])
2. Verify pause on-chain: read key "market_config_{marketId}_isPaused" == true
3. Notify team via alert channel
4. If global: Admin sends "pauseAll" 
5. Investigate root cause
6. If resolved: Admin sends "unpauseMarket" (guardian cannot unpause)
7. Post-mortem within 24 hours
```

### Communication

- Users notified via frontend banner (indexer flag)
- Social channels updated within 15 minutes of pause
- Post-mortem published within 48 hours

---

## 7. Audit Preparation Notes

When preparing for external audit:

1. Freeze RIDE contract code
2. Provide this threat model
3. Provide protocol-spec.md and state-schema.md
4. Provide all test results (unit + integration + E2E)
5. Provide deployment scripts and expected state
6. Document all assumptions about DecentralChain behavior
7. Highlight RIDE-specific patterns (no reentrancy, atomic invocations, storage model)
