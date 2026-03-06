# DCC Lending Protocol — State Schema v1

> **Version:** 0.1.0  
> **Last Updated:** 2026-03-06

This document defines every storage key used by the lending pool smart contract. Keys follow deterministic naming conventions and are designed for off-chain indexing.

---

## Key Naming Convention

```
{section}_{entity}_{identifier}_{field}
```

- **section**: Logical grouping (`mkt`, `pos`, `admin`, `oracle`, `cfg`, `evt`)
- **entity**: What the key describes
- **identifier**: Unique ID (marketId, address, etc.)
- **field**: Specific data field

All keys use underscore `_` as separator. All identifiers are lowercase or base58 addresses.

---

## 1. Global Configuration Keys

| Key | Type | Description | Example Value |
|-----|------|-------------|---------------|
| `cfg_protocol_paused` | `Boolean` | Global protocol pause flag | `false` |
| `cfg_staleness_limit_ms` | `Int` | Oracle staleness limit in ms | `300000` |
| `cfg_min_dust_amount` | `Int` | Minimum position size | `1000` |
| `cfg_treasury_address` | `String` | Protocol treasury address | `"3N..."` |
| `cfg_oracle_contract` | `String` | Oracle contract address | `"3M..."` |

---

## 2. Admin Role Keys

| Key | Type | Description |
|-----|------|-------------|
| `admin_protocol_admin` | `String` | Protocol admin address |
| `admin_risk_admin` | `String` | Risk admin address |
| `admin_oracle_admin` | `String` | Oracle admin address |
| `admin_pause_guardian` | `String` | Pause guardian address |
| `admin_treasury_admin` | `String` | Treasury admin address |

### Role Transfer (Pending)

| Key | Type | Description |
|-----|------|-------------|
| `admin_pending_{role}` | `String` | Proposed new holder for `{role}` |
| `admin_pending_{role}_proposer` | `String` | Who proposed the transfer |
| `admin_pending_{role}_timestamp` | `Int` | When the proposal was made |

---

## 3. Market Configuration Keys

All market keys are prefixed with `mkt_{marketId}_`.

### Market Identity & Assets

| Key | Type | Description |
|-----|------|-------------|
| `mkt_{marketId}_exists` | `Boolean` | Whether market is registered |
| `mkt_{marketId}_collateral_asset` | `String` | Collateral asset ID |
| `mkt_{marketId}_borrow_asset` | `String` | Borrow asset ID |
| `mkt_{marketId}_collateral_decimals` | `Int` | Collateral asset decimals |
| `mkt_{marketId}_borrow_decimals` | `Int` | Borrow asset decimals |
| `mkt_{marketId}_oracle_key` | `String` | Oracle key prefix for price lookup |

### Risk Parameters

| Key | Type | Description | Bounds |
|-----|------|-------------|--------|
| `mkt_{marketId}_max_ltv_bps` | `Int` | Max loan-to-value (bps) | `[100, 9400]` |
| `mkt_{marketId}_liq_threshold_bps` | `Int` | Liquidation threshold (bps) | `[maxLtv+100, 9500]` |
| `mkt_{marketId}_liq_bonus_bps` | `Int` | Liquidation bonus (bps) | `[0, 2000]` |
| `mkt_{marketId}_reserve_factor_bps` | `Int` | Reserve factor (bps) | `[0, 5000]` |
| `mkt_{marketId}_close_factor_bps` | `Int` | Close factor for liquidation (bps) | `[2500, 10000]` |

### Caps

| Key | Type | Description |
|-----|------|-------------|
| `mkt_{marketId}_supply_cap` | `Int` | Max total supply (smallest unit) |
| `mkt_{marketId}_borrow_cap` | `Int` | Max total borrows (smallest unit) |

### Interest Rate Model

| Key | Type | Description |
|-----|------|-------------|
| `mkt_{marketId}_base_rate_bps` | `Int` | Base borrow rate per year (bps) |
| `mkt_{marketId}_slope1_bps` | `Int` | Slope below kink (bps) |
| `mkt_{marketId}_slope2_bps` | `Int` | Slope above kink (bps) |
| `mkt_{marketId}_kink_bps` | `Int` | Kink utilization (bps) |

### Market State (Mutable)

| Key | Type | Description |
|-----|------|-------------|
| `mkt_{marketId}_total_supplied` | `Int` | Total collateral supplied |
| `mkt_{marketId}_total_borrowed` | `Int` | Total outstanding borrows (principal) |
| `mkt_{marketId}_total_reserves` | `Int` | Accumulated protocol reserves |
| `mkt_{marketId}_borrow_index` | `Int` | Cumulative borrow index (18 decimals) |
| `mkt_{marketId}_last_accrual_ts` | `Int` | Last interest accrual timestamp (ms) |

### Pause Flags

| Key | Type | Description |
|-----|------|-------------|
| `mkt_{marketId}_paused` | `Boolean` | Market-level pause |
| `mkt_{marketId}_borrow_paused` | `Boolean` | Borrowing paused |
| `mkt_{marketId}_withdraw_paused` | `Boolean` | Withdrawals paused |
| `mkt_{marketId}_liquidation_paused` | `Boolean` | Liquidations paused |

---

## 4. User Position Keys

All position keys are prefixed with `pos_{marketId}_{userAddress}_`.

| Key | Type | Description |
|-----|------|-------------|
| `pos_{marketId}_{addr}_supplied` | `Int` | Collateral supplied amount |
| `pos_{marketId}_{addr}_collateral_enabled` | `Boolean` | Collateral counting flag |
| `pos_{marketId}_{addr}_borrow_principal` | `Int` | Borrow principal (at snapshot index) |
| `pos_{marketId}_{addr}_borrow_index_snap` | `Int` | Borrow index at last borrow/repay |
| `pos_{marketId}_{addr}_last_action_ts` | `Int` | Last action timestamp |

### Derived (Computed Off-Chain, not stored)

These values are computed from stored state and are NOT stored on-chain:

- `currentDebt = borrowPrincipal * currentBorrowIndex / borrowIndexSnapshot` (round UP)
- `healthFactor = (supplied * price * liqThreshold) / (currentDebt * borrowPrice * BPS_BASE)` (round DOWN)
- `borrowPower = (supplied * price * maxLtv / BPS_BASE) - currentDebtValue` (round DOWN)

---

## 5. Oracle State Keys (on Oracle Contract)

These keys exist on the **oracle contract**, not the lending pool:

| Key | Type | Description |
|-----|------|-------------|
| `price_{assetId}` | `Int` | Latest price (in price base units) |
| `timestamp_{assetId}` | `Int` | Price publication timestamp (ms) |
| `publisher_{assetId}` | `String` | Publisher address |
| `oracle_price_decimals` | `Int` | Decimal places for prices (e.g., 6) |
| `oracle_publisher_allowlist_{addr}` | `Boolean` | Whether address is authorized publisher |

---

## 6. Event Data Keys

Events are stored as data entries for indexing. They use the transaction ID as part of the key to ensure uniqueness.

### Deposit Event

| Key | Type |
|-----|------|
| `evt_deposit_{txId}_market` | `String` |
| `evt_deposit_{txId}_user` | `String` |
| `evt_deposit_{txId}_amount` | `Int` |
| `evt_deposit_{txId}_ts` | `Int` |

### Withdraw Event

| Key | Type |
|-----|------|
| `evt_withdraw_{txId}_market` | `String` |
| `evt_withdraw_{txId}_user` | `String` |
| `evt_withdraw_{txId}_amount` | `Int` |
| `evt_withdraw_{txId}_ts` | `Int` |

### Borrow Event

| Key | Type |
|-----|------|
| `evt_borrow_{txId}_market` | `String` |
| `evt_borrow_{txId}_user` | `String` |
| `evt_borrow_{txId}_amount` | `Int` |
| `evt_borrow_{txId}_new_debt` | `Int` |
| `evt_borrow_{txId}_ts` | `Int` |

### Repay Event

| Key | Type |
|-----|------|
| `evt_repay_{txId}_market` | `String` |
| `evt_repay_{txId}_user` | `String` |
| `evt_repay_{txId}_amount` | `Int` |
| `evt_repay_{txId}_remaining_debt` | `Int` |
| `evt_repay_{txId}_ts` | `Int` |

### Liquidation Event

| Key | Type |
|-----|------|
| `evt_liq_{txId}_market` | `String` |
| `evt_liq_{txId}_borrower` | `String` |
| `evt_liq_{txId}_liquidator` | `String` |
| `evt_liq_{txId}_repaid` | `Int` |
| `evt_liq_{txId}_seized` | `Int` |
| `evt_liq_{txId}_ts` | `Int` |

### Accrual Event

| Key | Type |
|-----|------|
| `evt_accrue_{txId}_market` | `String` |
| `evt_accrue_{txId}_new_index` | `Int` |
| `evt_accrue_{txId}_interest` | `Int` |
| `evt_accrue_{txId}_reserves` | `Int` |
| `evt_accrue_{txId}_ts` | `Int` |

### Admin Event

| Key | Type |
|-----|------|
| `evt_admin_{txId}_action` | `String` |
| `evt_admin_{txId}_caller` | `String` |
| `evt_admin_{txId}_params` | `String` |
| `evt_admin_{txId}_ts` | `Int` |

---

## 7. Key Count Estimate

For a protocol with M markets and U users:

- Global config: ~5 keys
- Admin roles: ~5 active + ~15 pending = ~20 keys
- Per market: ~25 keys × M
- Per user-market position: ~5 keys × M × U
- Events: grows linearly with transactions

**Total static keys:** ~25 + 25M + 5MU

For 5 markets and 1000 users: ~25 + 125 + 25,000 = ~25,150 keys

This is well within DecentralChain's data entry capacity.

---

## 8. Key Versioning

All keys implicitly belong to schema version 1. If schema evolution is needed:
- New keys get a version prefix (e.g., `v2_mkt_{marketId}_...`)
- Migration scripts read v1 and write v2
- Old keys are left in place (immutable chain)

---

## 9. Data Entry Size Constraints

DecentralChain (Waves-derived) constraints:
- Max key length: 400 bytes
- Max string value: 32,767 bytes
- Max data entries per transaction: 100
- Max transaction size: ~150KB

All keys in this schema are well under 400 bytes. Event keys use txId (44 chars base58) keeping total length reasonable.
