# dcc-lend-indexer

Indexer service and REST API for the DCC Lending Protocol.

## Overview

Ingests on-chain events and state from the lending pool contract, stores structured data in PostgreSQL, computes derived metrics, and serves a REST API for the frontend and external consumers.

## Features

- **Event ingestion** — processes contract data entries and transactions
- **Derived fields** — computes APY, utilization, TVL, health factors
- **REST API** — Fastify-based API with pagination, filtering, sorting
- **Time-series snapshots** — periodic market and user state snapshots
- **Health checks** — readiness/liveness endpoints

## Entities

- `Market` — market configuration and current state
- `Position` — user positions per market
- `DepositEvent`, `WithdrawEvent`, `BorrowEvent`, `RepayEvent`
- `LiquidationEvent`
- `OracleUpdate`
- `MarketSnapshot` — periodic market metrics
- `UserSnapshot` — periodic user position snapshots

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/markets` | List all markets |
| GET | `/markets/:id` | Market detail |
| GET | `/users/:address/positions` | User positions |
| GET | `/markets/:id/history` | Market time-series |
| GET | `/liquidations` | Recent liquidations |
| GET | `/health` | Service health |

## Running

```bash
pnpm db:migrate  # run database migrations
pnpm dev         # development with hot reload
pnpm start       # production
```

## Configuration

| Variable | Description |
|----------|-------------|
| `INDEXER_DB_URL` | PostgreSQL connection string |
| `INDEXER_START_HEIGHT` | Block height to start indexing from |
| `INDEXER_POLL_INTERVAL_MS` | How often to poll for new blocks |
| `INDEXER_API_PORT` | REST API port |
