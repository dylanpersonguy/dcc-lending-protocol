# DCC Lending Protocol — Protocol Specification v1

> **Version:** 0.1.0  
> **Status:** Draft  
> **Last Updated:** 2026-03-06  
> **Authors:** DCC Protocol Team

---

## Table of Contents

1. [Overview](#1-overview)
2. [Design Principles](#2-design-principles)
3. [Market Model](#3-market-model)
4. [Position Model](#4-position-model)
5. [Core Operations](#5-core-operations)
6. [Interest Rate Model](#6-interest-rate-model)
7. [Oracle System](#7-oracle-system)
8. [Risk Engine](#8-risk-engine)
9. [Liquidation Mechanics](#9-liquidation-mechanics)
10. [Admin & Guardian System](#10-admin--guardian-system)
11. [Math Conventions](#11-math-conventions)
12. [Invariants](#12-invariants)
13. [Event Model](#13-event-model)
14. [Upgrade Path](#14-upgrade-path)

---

## 1. Overview

The DCC Lending Protocol is an isolated-market lending/borrowing system built natively on DecentralChain using RIDE smart contracts. Users can deposit supported collateral assets and borrow a base asset against that collateral, subject to risk parameters set by protocol administrators.

### What This Protocol Is

- A secured lending protocol where collateral must always exceed debt by a configurable margin
- An isolated-market system where each market operates independently
- A partial-liquidation protocol where undercollateralized positions are partially wound down
- An admin-curated protocol where asset listings and risk parameters are controlled by authorized roles

### What This Protocol Is NOT (v1)

- Not a cross-collateral system — each market is isolated
- Not a flash-loan provider
- Not a leveraged-trading platform
- Not a governance-token-emitting system
- Not a permissionless-listing platform
- Not composable with external DeFi protocols in v1

---

## 2. Design Principles

### 2.1 Security First

Every state transition validates all preconditions. No shortcut paths exist. Every arithmetic operation has documented rounding behavior.

### 2.2 Minimal Attack Surface

The protocol does exactly one thing: secured lending with partial liquidation. No extraneous features.

### 2.3 Deterministic Math

All calculations use integer arithmetic with basis points (1 bp = 0.01% = 1/10000). No floating point. All rounding directions are explicit and documented.

### 2.4 Fail Closed

When in doubt, the protocol rejects the operation. Stale oracles, invalid parameters, and edge cases all result in transaction rejection, never silent continuation.

### 2.5 Auditability

State keys are deterministic and inspectable. Every operation emits sufficient data entries for off-chain indexing. Contract logic is linear and avoids complex branching.

---

## 3. Market Model

### 3.1 Market Definition

Each market is an isolated lending environment with:

| Field | Type | Description |
|-------|------|-------------|
| `marketId` | `String` | Unique identifier (e.g., `"DCC_USDN"`) |
| `collateralAssetId` | `String` | Asset ID of the collateral token |
| `borrowAssetId` | `String` | Asset ID of the base borrow token |
| `oracleKey` | `String` | Key prefix for oracle price data |
| `collateralDecimals` | `Int` | Decimal places for collateral asset |
| `borrowDecimals` | `Int` | Decimal places for borrow asset |
| `maxLtvBps` | `Int` | Maximum loan-to-value in basis points |
| `liquidationThresholdBps` | `Int` | LTV at which liquidation is allowed |
| `liquidationBonusBps` | `Int` | Bonus collateral given to liquidators |
| `reserveFactorBps` | `Int` | Protocol's cut of interest |
| `closeFactorBps` | `Int` | Max % of debt liquidatable in one tx |
| `supplyCap` | `Int` | Max collateral supply (in smallest unit) |
| `borrowCap` | `Int` | Max total borrows (in smallest unit) |
| `borrowIndex` | `Int` | Cumulative borrow interest index (18 decimals) |
| `totalBorrowed` | `Int` | Total outstanding borrows |
| `totalSupplied` | `Int` | Total collateral supplied |
| `totalReserves` | `Int` | Accumulated protocol reserves |
| `lastAccrualTimestamp` | `Int` | Last time interest was accrued |
| `protocolPaused` | `Boolean` | Global pause |
| `marketPaused` | `Boolean` | This market paused |
| `borrowPaused` | `Boolean` | Borrowing paused |
| `withdrawPaused` | `Boolean` | Withdrawals paused |
| `liquidationPaused` | `Boolean` | Liquidations paused |

### 3.2 Interest Rate Model Parameters

Each market has an associated kinked rate model:

| Field | Type | Description |
|-------|------|-------------|
| `baseRateBps` | `Int` | Base borrow rate per year in bps |
| `slope1Bps` | `Int` | Rate slope below kink in bps |
| `slope2Bps` | `Int` | Rate slope above kink in bps |
| `kinkUtilizationBps` | `Int` | Utilization kink point in bps |

### 3.3 Market Constraints

- `maxLtvBps < liquidationThresholdBps` — always true, or positions would be liquidatable at max borrow
- `liquidationThresholdBps <= 9500` — hard cap to ensure minimum safety margin
- `liquidationBonusBps <= 2000` — hard cap to prevent excessive liquidator profit
- `reserveFactorBps <= 5000` — protocol cannot take more than 50% of interest
- `closeFactorBps >= 2500 && closeFactorBps <= 10000` — liquidators must repay at least 25%
- `supplyCap > 0 && borrowCap > 0`
- `collateralAssetId != borrowAssetId` — no self-referential markets

---

## 4. Position Model

### 4.1 User Position

Each user has one position per market, stored on-chain:

| Field | Type | Description |
|-------|------|-------------|
| `supplied` | `Int` | Amount of collateral supplied (smallest unit) |
| `collateralEnabled` | `Boolean` | Whether supply counts as collateral |
| `borrowedPrincipal` | `Int` | Original borrow amount at time of borrow |
| `borrowIndexSnapshot` | `Int` | Borrow index at time of last borrow/repay |
| `lastActionTimestamp` | `Int` | Timestamp of last user action |

### 4.2 Current Debt Calculation

```
currentDebt = borrowedPrincipal * currentBorrowIndex / borrowIndexSnapshot
```

**Rounding:** Round UP — owed debt should never be understated.

### 4.3 Health Factor

```
healthFactor = (supplied * collateralPrice * liquidationThresholdBps) 
             / (currentDebt * borrowPrice * BPS_BASE)
```

- `healthFactor >= BPS_BASE (10000)` → healthy
- `healthFactor < BPS_BASE (10000)` → liquidatable

**Rounding:** Round DOWN — health factor should never be overstated (safer for protocol).

---

## 5. Core Operations

### 5.1 Deposit (Supply Collateral)

**Preconditions:**
- Market exists and is not paused
- Asset matches market's `collateralAssetId`
- Payment amount > 0
- `totalSupplied + amount <= supplyCap`

**Effects:**
1. Accrue interest for market
2. Increase user's `supplied` by payment amount
3. Increase market's `totalSupplied`
4. Set `collateralEnabled = true` by default on first deposit
5. Record timestamp

**Rounding:** N/A — deposit is exact payment amount.

### 5.2 Withdraw Collateral

**Preconditions:**
- Market exists and is not paused (`withdrawPaused == false`)
- User has sufficient `supplied >= amount`
- After withdrawal, if user has active borrows, health factor must remain >= `BPS_BASE`
- Oracle price is not stale

**Effects:**
1. Accrue interest for market
2. Decrease user's `supplied` by withdrawal amount
3. Decrease market's `totalSupplied`
4. Transfer collateral to user
5. Record timestamp

**Rounding:** Health factor check rounds DOWN (conservative — user cannot withdraw into unsafe territory).

### 5.3 Borrow

**Preconditions:**
- Market exists and is not paused (`borrowPaused == false`)
- User has collateral (`supplied > 0`, `collateralEnabled == true`)
- `totalBorrowed + amount <= borrowCap`
- After borrow, health factor calculated using `maxLtvBps` (not liquidation threshold) must remain >= `BPS_BASE`
- Oracle price is not stale
- Amount > 0

**Effects:**
1. Accrue interest for market
2. Snapshot current `borrowIndex` to user's `borrowIndexSnapshot`
3. Add borrow amount to user's `borrowedPrincipal` (adjusted for existing debt)
4. Increase market's `totalBorrowed`
5. Transfer borrow asset to user
6. Record timestamp

**Rounding:** Borrow power check rounds DOWN (conservative — user cannot borrow more than safe).

### 5.4 Repay

**Preconditions:**
- Market exists and is not paused
- User has outstanding debt
- Payment asset matches `borrowAssetId`
- Payment amount > 0

**Effects:**
1. Accrue interest for market
2. Calculate current debt
3. Actual repay = min(payment, currentDebt)
4. Reduce user's debt (recalculate `borrowedPrincipal` and snapshot `borrowIndex`)
5. Decrease market's `totalBorrowed`
6. Refund overpayment if payment > currentDebt
7. Record timestamp

**Rounding:** Current debt rounds UP (user owes at least this much). New principal after repay rounds UP (remaining debt never understated).

### 5.5 Liquidate

See [Section 9: Liquidation Mechanics](#9-liquidation-mechanics).

---

## 6. Interest Rate Model

### 6.1 Utilization Rate

```
utilization = totalBorrowed * BPS_BASE / totalSupplied
```

If `totalSupplied == 0`, utilization is 0.

**Rounding:** Round DOWN — utilization never overstated.

### 6.2 Borrow Rate Per Year

Kinked model:

```
if utilization <= kinkUtilizationBps:
  borrowRate = baseRateBps + (utilization * slope1Bps / kinkUtilizationBps)
else:
  excessUtilization = utilization - kinkUtilizationBps
  maxExcess = BPS_BASE - kinkUtilizationBps
  borrowRate = baseRateBps 
             + slope1Bps 
             + (excessUtilization * slope2Bps / maxExcess)
```

**Rounding:** Round DOWN for rate calculation — protocol never overstates the rate.

### 6.3 Supply Rate Per Year

```
supplyRate = borrowRate * utilization * (BPS_BASE - reserveFactorBps) / (BPS_BASE * BPS_BASE)
```

**Rounding:** Round DOWN — displayed supply rate never overstated.

### 6.4 Interest Accrual

Interest is accrued lazily — only when a user action triggers it.

```
elapsedSeconds = currentTimestamp - lastAccrualTimestamp
borrowRatePerSecond = borrowRatePerYear / SECONDS_PER_YEAR
accrualFactor = BPS_PRECISION + (borrowRatePerSecond * elapsedSeconds)
newBorrowIndex = borrowIndex * accrualFactor / BPS_PRECISION
interestAccrued = totalBorrowed * (accrualFactor - BPS_PRECISION) / BPS_PRECISION
reserveAccrued = interestAccrued * reserveFactorBps / BPS_BASE
```

Where `BPS_PRECISION = 10^18` (18-decimal fixed-point for index precision).

**Rounding:**
- `newBorrowIndex`: Round UP — index must monotonically increase
- `interestAccrued`: Round UP — interest should never be understated
- `reserveAccrued`: Round DOWN — protocol reserves are conservative

### 6.5 Index Properties

- `borrowIndex` starts at `10^18` (= 1.0 in 18-decimal fixed-point)
- `borrowIndex` is strictly monotonically increasing
- `borrowIndex` is updated on every market-touching action

---

## 7. Oracle System

### 7.1 Architecture

Prices are published to a dedicated oracle contract on-chain by an authorized off-chain publisher service. The lending pool reads prices from the oracle contract and validates them.

### 7.2 On-Chain Oracle Data

For each price feed:

| Key | Type | Description |
|-----|------|-------------|
| `price_{assetId}` | `Int` | Price in base units (e.g., USD cents) |
| `timestamp_{assetId}` | `Int` | Publication timestamp (milliseconds) |
| `publisher_{assetId}` | `String` | Publisher address for attribution |

### 7.3 Oracle Validation Rules (Enforced in Lending Pool)

Before any price-dependent operation, the lending pool validates:

1. **Price exists** — key must be present in oracle contract state
2. **Price > 0** — zero or negative-equivalent prices are rejected
3. **Staleness** — `currentTimestamp - priceTimestamp <= stalenessLimitMs`
4. **Publisher authorized** — publisher address is in the allowlist

If ANY validation fails, the operation is rejected. There is no fallback price mechanism in v1.

### 7.4 Off-Chain Publisher Requirements

The oracle publisher service must:

1. Fetch prices from >= 3 independent sources
2. Compute median price (outlier-resistant)
3. Apply deviation threshold — only publish if price changed by >= threshold
4. Respect heartbeat — always publish within heartbeat interval regardless of deviation
5. Implement circuit breaker — halt on >X% price change in single interval
6. Log all source data for forensic analysis
7. Monitor for source failures and alert

### 7.5 Price Precision

All prices are stored as integers in a common base denomination (e.g., USD with 6 decimal places). The oracle contract stores a `priceDecimals` configuration to document this.

---

## 8. Risk Engine

### 8.1 Borrow Power

```
borrowPower = (collateralValue * maxLtvBps / BPS_BASE) - currentDebtValue
```

Where:
- `collateralValue = supplied * collateralPrice / 10^collateralDecimals`
- `currentDebtValue = currentDebt * borrowPrice / 10^borrowDecimals`

**Rounding:** Round DOWN — user can never borrow more than safely allowed.

### 8.2 Health Factor

```
healthFactor = (collateralValue * liquidationThresholdBps) / (currentDebtValue * BPS_BASE)
```

Scaled to `BPS_BASE` (10000 = 1.0).

- `>= 10000` → healthy
- `< 10000` → liquidatable

If `currentDebtValue == 0`, health factor is infinite (represented as `MAX_INT`).

**Rounding:** Round DOWN — health never overstated.

### 8.3 Max Borrowable

```
maxBorrow = borrowPower * 10^borrowDecimals / borrowPrice
```

**Rounding:** Round DOWN — never allow more than safe.

### 8.4 Max Withdrawable

If no active borrow: `maxWithdrawable = supplied`

If active borrow:
```
requiredCollateralValue = currentDebtValue * BPS_BASE / liquidationThresholdBps
requiredCollateral = requiredCollateralValue * 10^collateralDecimals / collateralPrice
maxWithdrawable = supplied - requiredCollateral
```

**Rounding:** `requiredCollateral` rounds UP — user retains at least enough collateral.

### 8.5 Max Repayable

```
maxRepayable = currentDebt
```

**Rounding:** `currentDebt` rounds UP — user can always repay full debt.

---

## 9. Liquidation Mechanics

### 9.1 Eligibility

A position is eligible for liquidation when:
```
healthFactor < BPS_BASE (10000)
```

### 9.2 Partial Liquidation

V1 supports **partial liquidation only**. A liquidator may repay up to `closeFactorBps` of the borrower's outstanding debt.

```
maxRepayByLiquidator = currentDebt * closeFactorBps / BPS_BASE
actualRepay = min(liquidatorPayment, maxRepayByLiquidator)
```

### 9.3 Collateral Seizure

```
debtValueRepaid = actualRepay * borrowPrice / 10^borrowDecimals
collateralSeized = debtValueRepaid * (BPS_BASE + liquidationBonusBps) / (collateralPrice) * 10^collateralDecimals / BPS_BASE
```

**Rounding:** `collateralSeized` rounds DOWN — liquidator cannot take more than fair amount.

### 9.4 Reserve Cut

```
reserveCut = collateralSeized * reserveFactorBps / BPS_BASE / 2  // half the reserve factor as liquidation reserve
```

The reserve cut is taken from the seized collateral before transferring to the liquidator.

Actually simplified for v1:
```
liquidatorReceives = collateralSeized
```

Protocol reserves accrue through interest, not from liquidation collateral in v1.

### 9.5 Post-Liquidation Validation

After liquidation:
1. Borrower's `supplied` decreases by `collateralSeized`
2. Borrower's debt decreases by `actualRepay`
3. Market's `totalSupplied` decreases by `collateralSeized`
4. Market's `totalBorrowed` decreases by `actualRepay`
5. Liquidator receives collateral tokens
6. Verify: borrower's remaining position is not in a **worse** state than before (no increase in debt-to-collateral ratio when debt remains)

### 9.6 Edge Cases

- **Dust positions:** If remaining debt after liquidation < minimum dust threshold, the full position is liquidated
- **Insufficient collateral:** If `collateralSeized > borrower.supplied`, cap seizure at `borrower.supplied` (bad debt scenario — protocol absorbs loss via reserves)
- **Zero collateral price:** Reject liquidation (oracle validation prevents this)
- **Stale oracle:** Reject liquidation
- **Paused:** Rejected if `liquidationPaused == true`

---

## 10. Admin & Guardian System

### 10.1 Roles

| Role | Description |
|------|-------------|
| `protocolAdmin` | Top-level admin, can transfer any role |
| `riskAdmin` | Can update risk parameters within bounds |
| `oracleAdmin` | Can update oracle configs and source allowlist |
| `pauseGuardian` | Can pause protocol/market actions |
| `treasuryAdmin` | Can set treasury address, withdraw reserves |

### 10.2 Role Transfer (2-Step Handover)

1. Current holder calls `proposeNewRole(role, newAddress)`
2. New address calls `acceptRole(role)` to complete transfer
3. Until accepted, the current holder retains the role

### 10.3 Admin Actions

| Action | Required Role | Constraints |
|--------|---------------|-------------|
| Add market | `protocolAdmin` | All params validated |
| Update LTV | `riskAdmin` | `newMaxLtv < liquidationThreshold` |
| Update liquidation threshold | `riskAdmin` | `newThreshold > maxLtv`, `<= 9500` |
| Update liquidation bonus | `riskAdmin` | `<= 2000 bps` |
| Update reserve factor | `riskAdmin` | `<= 5000 bps` |
| Update close factor | `riskAdmin` | `2500-10000 bps` |
| Update supply cap | `riskAdmin` | `> 0` |
| Update borrow cap | `riskAdmin` | `> 0` |
| Update rate model | `riskAdmin` | All params >= 0, kink <= BPS_BASE |
| Pause protocol | `pauseGuardian`+ | — |
| Unpause protocol | `protocolAdmin` | — |
| Pause market action | `pauseGuardian`+ | — |
| Unpause market action | `protocolAdmin` | — |
| Update oracle config | `oracleAdmin` | staleness > 0 |
| Set treasury | `treasuryAdmin` | Valid address |
| Withdraw reserves | `treasuryAdmin` | `<= totalReserves` |
| Propose role transfer | Current holder | — |
| Accept role transfer | Proposed holder | — |

+`pauseGuardian` can pause but only `protocolAdmin` can unpause (asymmetric — easier to halt, harder to resume).

### 10.4 Timelock Readiness

V1 operates with direct admin calls. However, all admin functions accept a `nonce` parameter and all state keys for pending actions are structured to support future timelock wrapping without contract redeployment.

---

## 11. Math Conventions

### 11.1 Number Representation

| Type | Representation | Example |
|------|---------------|---------|
| Asset amounts | `Int` in smallest unit | `100_000_000` = 1.0 DCC (8 decimals) |
| Basis points | `Int` where 10000 = 100% | `7500` = 75% |
| Prices | `Int` in price base units | `1_000_000` = $1.00 (6 decimals) |
| Borrow index | `Int` in 18-decimal fixed-point | `1_000_000_000_000_000_000` = 1.0 |
| Timestamps | `Int` in milliseconds | Unix epoch ms |

### 11.2 Constants

```
BPS_BASE          = 10000
INDEX_PRECISION   = 1_000_000_000_000_000_000  (10^18)
SECONDS_PER_YEAR  = 31_536_000  (365 days, no leap)
MAX_HEALTH_FACTOR = 2_147_483_647  (Int32 max, represents "infinite" health)
MIN_DUST_AMOUNT   = 1000  (minimum meaningful position size)
```

### 11.3 Rounding Policy

| Operation | Direction | Rationale |
|-----------|-----------|-----------|
| Current debt from index | UP | Debt is never understated |
| Health factor | DOWN | Health is never overstated |
| Borrow power | DOWN | User cannot over-borrow |
| Max withdrawable | DOWN | User retains enough collateral |
| Interest accrual (index) | UP | Index monotonically increases |
| Interest accrued amount | UP | Protocol receives at least owed interest |
| Reserve accrual | DOWN | Protocol reserves are conservative |
| Collateral seized | DOWN | Liquidator cannot over-seize |
| Supply rate | DOWN | Displayed rate never overstated |
| Borrow rate | DOWN | Rate calculation is conservative |
| Utilization | DOWN | Utilization never overstated |

### 11.4 Division Convention

Integer division `a / b` truncates (rounds toward zero) in RIDE. To round UP:
```
roundUp(a, b) = (a + b - 1) / b
```

This is used explicitly wherever UP rounding is required.

---

## 12. Invariants

These invariants must hold after every state transition:

### 12.1 Supply Invariants
1. `market.totalSupplied == sum(user.supplied for all users in market)`
2. `market.totalSupplied <= market.supplyCap`
3. `user.supplied >= 0` for all users

### 12.2 Borrow Invariants
4. `market.totalBorrowed <= market.borrowCap`
5. `user.borrowedPrincipal >= 0` for all users
6. If `user.borrowedPrincipal > 0`, then `user.borrowIndexSnapshot > 0`

### 12.3 Rate Invariants
7. `market.borrowIndex >= INDEX_PRECISION` (starts at 1.0, only increases)
8. `market.borrowIndex(t2) >= market.borrowIndex(t1)` for `t2 > t1`
9. `market.lastAccrualTimestamp <= currentTimestamp`

### 12.4 Risk Invariants
10. After any user action (except liquidation), `healthFactor >= BPS_BASE` if user has borrows
11. No borrow can reduce health factor below BPS_BASE (checked against maxLtvBps)
12. No withdrawal can reduce health factor below BPS_BASE

### 12.5 Liquidation Invariants
13. Liquidation only when `healthFactor < BPS_BASE`
14. `actualRepay <= maxRepayByLiquidator`
15. `collateralSeized <= borrower.supplied`
16. After liquidation, remaining debt-to-collateral ratio is not worse (if position remains)

### 12.6 Admin Invariants
17. `market.maxLtvBps < market.liquidationThresholdBps`
18. `market.liquidationThresholdBps <= 9500`
19. `market.liquidationBonusBps <= 2000`
20. Paused actions cannot execute

### 12.7 Oracle Invariants
21. No price-dependent operation succeeds with stale oracle data
22. No price-dependent operation succeeds with zero/invalid prices

---

## 13. Event Model

Operations emit data entries that the indexer can track:

| Event Type | Key Pattern | Data |
|------------|-------------|------|
| Deposit | `evt_deposit_{txId}` | marketId, user, amount, timestamp |
| Withdraw | `evt_withdraw_{txId}` | marketId, user, amount, timestamp |
| Borrow | `evt_borrow_{txId}` | marketId, user, amount, newDebt, timestamp |
| Repay | `evt_repay_{txId}` | marketId, user, amount, remainingDebt, timestamp |
| Liquidation | `evt_liq_{txId}` | marketId, borrower, liquidator, repaid, seized, timestamp |
| Accrual | `evt_accrue_{txId}` | marketId, newIndex, interestAccrued, timestamp |
| Admin | `evt_admin_{txId}` | action, params, caller, timestamp |
| Pause | `evt_pause_{txId}` | scope, paused, caller, timestamp |

---

## 14. Upgrade Path

V1 is deployed as an immutable contract. Future versions may:

1. Deploy a new contract version
2. Migrate state via admin-authorized migration transaction
3. Update SDK and frontend to point to new contract
4. Deprecate old contract (pause all actions)

The 2-step admin transfer pattern and nonce-based operations prepare for future timelock and governance integrations.

---

## Appendix A: Example Market Configuration

```
Market: DCC_USDN
  collateralAssetId: "DCC" (native token)
  borrowAssetId: "USDN_ASSET_ID"
  maxLtvBps: 7000 (70%)
  liquidationThresholdBps: 8000 (80%)
  liquidationBonusBps: 500 (5%)
  reserveFactorBps: 1000 (10%)
  closeFactorBps: 5000 (50%)
  supplyCap: 10_000_000_00000000 (10M DCC, 8 decimals)
  borrowCap: 5_000_000_000000 (5M USDN, 6 decimals)
  baseRateBps: 200 (2%)
  slope1Bps: 1000 (10%)
  slope2Bps: 30000 (300%)
  kinkUtilizationBps: 8000 (80%)
```

## Appendix B: Glossary

| Term | Definition |
|------|-----------|
| **BPS** | Basis points. 1 bp = 0.01%. 10000 bps = 100%. |
| **Health Factor** | Ratio of risk-adjusted collateral to debt. >= 1.0 is safe. |
| **LTV** | Loan-to-Value. Ratio of debt to collateral value. |
| **Kink** | Utilization point where interest rate curve steepens. |
| **Utilization** | Ratio of total borrows to total supply. |
| **Accrual** | Process of updating accumulated interest. |
| **Close Factor** | Maximum percentage of debt that can be liquidated in one transaction. |
| **Reserve Factor** | Protocol's share of interest income. |
| **Dust** | Amounts too small to be economically meaningful. |
| **RIDE** | Smart contract language for DecentralChain (Waves-derived). |
