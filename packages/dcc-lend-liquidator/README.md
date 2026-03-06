# dcc-lend-liquidator

Off-chain liquidation bot for the DCC Lending Protocol.

## Overview

Monitors all active positions, identifies undercollateralized borrowers, computes optimal partial liquidation amounts, and executes liquidation transactions.

## Features

- **Position monitoring** — polls contract state for unhealthy positions
- **Liquidation quoting** — calculates optimal repay amount and expected collateral
- **Profit filtering** — only executes profitable liquidations above threshold
- **Partial liquidation** — respects close factor limits
- **Gas estimation** — estimates transaction cost before execution
- **Retry logic** — handles transient failures gracefully
- **Metrics** — exposes liquidation stats for monitoring

## Configuration

| Variable | Description |
|----------|-------------|
| `LIQUIDATOR_SEED` | Seed phrase for the liquidator account |
| `LIQUIDATOR_MIN_PROFIT_BPS` | Minimum profit margin to execute |
| `LIQUIDATOR_POLL_INTERVAL_MS` | How often to scan for liquidations |
| `LIQUIDATOR_MAX_GAS_PER_TX` | Max fee per liquidation tx |

## Running

```bash
pnpm dev     # development with hot reload
pnpm start   # production
```

## Security Notes

- Liquidator seed must be kept secret
- Bot should have sufficient base asset balance to repay debts
- Profit calculations must account for tx fees
- Never liquidate positions that are healthy — double-check on-chain state
- Rate-limit execution to avoid self-DOS
