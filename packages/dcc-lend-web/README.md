# dcc-lend-web

Frontend dApp for the DCC Lending Protocol.

## Overview

A React-based single-page application that allows users to interact with the lending protocol — supply assets, borrow against collateral, repay loans, and monitor positions.

## Screens

1. **Markets List** — overview of all available markets with key metrics
2. **Market Detail** — supply/borrow rates, utilization, caps, oracle price
3. **Dashboard** — user's positions across all markets, aggregate health
4. **Position Detail** — detailed view of a single market position
5. **Admin Panel** — (feature-flagged) market management for admins
6. **Risk Warnings** — modal overlays for health factor alerts
7. **Transaction Status** — pending/confirmed/failed tx tracking

## Features

- Wallet connect via DecentralChain signer stack
- Supply / Withdraw / Borrow / Repay transaction flows
- Health factor visualization with color-coded warnings
- Max action calculators (max deposit, max borrow, max withdraw)
- Transaction simulation preview where possible
- Read-only fallback mode when wallet unavailable
- Mobile responsive layout
- Dark/light theme support

## Tech Stack

- React 18
- TypeScript
- Vite
- TailwindCSS
- React Router
- TanStack Query
- dcc-lend-sdk (workspace dependency)

## Running

```bash
pnpm dev       # start dev server
pnpm build     # production build
pnpm preview   # preview production build
```

## Configuration

Frontend config is driven by `VITE_*` env vars. See `.env.example` at repo root.
