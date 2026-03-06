# dcc-lend-config

Shared configuration for the DCC Lending Protocol — chain configs, market definitions, risk parameters, and contract addresses.

## Contents

```
src/
  chains/     → Chain-specific configs (testnet, mainnet)
  markets/    → Market definitions and asset configs
  risk/       → Risk parameter definitions and bounds
  addresses/  → Contract address maps per environment
```

## Usage

```typescript
import { getChainConfig, getMarketConfig } from 'dcc-lend-config';

const chain = getChainConfig('testnet');
const market = getMarketConfig('DCC_USDN');
```

## Validation

All configs are validated at load time with Zod schemas. Invalid configurations will throw with descriptive error messages.

## Adding a New Market

1. Add market definition in `src/markets/`
2. Set risk parameters in `src/risk/`
3. Deploy oracle feed
4. Register market via admin transaction
5. Update address map
