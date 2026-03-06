# dcc-lend-oracle

Off-chain oracle publisher service for the DCC Lending Protocol.

## Overview

Fetches asset prices from multiple external sources, aggregates them using a median/bounded strategy, validates the result, and publishes signed price updates to the DecentralChain oracle contract.

## Features

- **Multiple source adapters** — pluggable price source architecture
- **Median aggregation** — outlier-resistant price computation
- **Staleness detection** — rejects stale or missing source data
- **Deviation threshold** — skips publish if price hasn't moved enough
- **Heartbeat** — guaranteed publish within configurable interval
- **Circuit breaker** — halts on abnormal price movement
- **Signed updates** — cryptographic proof of publisher identity
- **Admin allowlist** — only authorized sources accepted on-chain

## Configuration

Environment variables (see `.env.example` at repo root):

| Variable | Description |
|----------|-------------|
| `ORACLE_PUBLISHER_SEED` | Seed phrase for the publisher account |
| `ORACLE_HEARTBEAT_MS` | Max time between publishes |
| `ORACLE_STALENESS_LIMIT_MS` | Max age of source data |
| `ORACLE_DEVIATION_THRESHOLD_BPS` | Min price change to trigger publish |
| `ORACLE_PORT` | Health check / metrics port |

## Running

```bash
pnpm dev     # development with hot reload
pnpm start   # production
```

## Security Notes

- Publisher seed must be kept secret and rotated periodically
- Multiple independent sources should be configured
- Circuit breaker prevents publishing during extreme volatility
- On-chain contract rejects updates from unauthorized publishers
- Source failures are logged and do not produce partial publishes
