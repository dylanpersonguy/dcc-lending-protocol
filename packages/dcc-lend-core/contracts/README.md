# DCC Lending Protocol — RIDE Smart Contracts

## contracts/

### lending_pool.ride
The main lending pool contract implementing:
- Deposit / Withdraw / Borrow / Repay / Liquidate
- Interest accrual (kinked rate model)
- Oracle price management
- Admin / Guardian role management
- Market configuration

### Deployment
See `scripts/deploy.ts` for deployment automation.

## Testing
Contract tests are in `tests/` and use the DecentralChain test framework.
```bash
pnpm test
```
