# dcc-lend-sdk

TypeScript SDK for interacting with the DCC Lending Protocol.

## Features

- **Market math helpers** — utilization, rates, health factor, borrow power
- **Transaction builders** — deposit, withdraw, borrow, repay, liquidate
- **Contract encoders/decoders** — state key parsing, data entry decoding
- **Oracle types** — price data structures, validation
- **Risk calculators** — health factor, liquidation quotes, max actions
- **Config loaders** — market and chain config loading with Zod validation

## Installation

```bash
pnpm add dcc-lend-sdk
```

## Usage

```typescript
import { calculateHealthFactor, buildDepositTx } from 'dcc-lend-sdk';

// Calculate health factor
const hf = calculateHealthFactor({
  collateralValueBps: 150_000_000n,
  borrowValueBps: 100_000_000n,
  liquidationThresholdBps: 8000n,
});

// Build a deposit transaction
const tx = buildDepositTx({
  marketId: 'DCC_USDN',
  amount: 1_000_000_00n, // 100.00 in 6-decimal asset
  senderPublicKey: '...',
});
```

## Math Conventions

- All monetary values are `bigint` in the smallest asset unit
- All rate/factor values use basis points (1 bp = 0.01%)
- Rounding: **always round against the user** (down for withdrawals/borrows, up for repayments)
- Interest indices use 18-decimal fixed-point scaled as bigint

## Testing

```bash
pnpm test
```
