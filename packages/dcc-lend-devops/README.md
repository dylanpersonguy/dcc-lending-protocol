# dcc-lend-devops

Docker, CI/CD, deployment scripts, and observability configurations for the DCC Lending Protocol.

## Contents

```
docker/       → Dockerfiles and docker-compose configs
ci/           → GitHub Actions / CI pipeline definitions
scripts/      → Deployment and operational scripts
monitoring/   → Prometheus, Grafana, alerting configs
```

## Docker

```bash
pnpm docker:build   # build all service images
pnpm docker:up      # start all services
pnpm docker:down    # stop all services
pnpm docker:logs    # tail logs
```

## Local Development Stack

Docker Compose provides:
- PostgreSQL (for indexer)
- Oracle publisher
- Liquidator bot
- Indexer + API
- Frontend dev server

## Production Deployment

See `scripts/` for deployment automation. Production deployment requires:
1. External audit completion
2. Operational checklist sign-off
3. Multi-sig admin setup
4. Monitoring and alerting configured
5. Emergency procedures documented and tested
