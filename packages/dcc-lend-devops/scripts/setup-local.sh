#!/usr/bin/env bash
# DCC Lending Protocol — Local Development Setup
#
# Usage: ./scripts/setup-local.sh
#
# Prerequisites: Node.js 20+, pnpm 9+, Docker (for PostgreSQL)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../../../" && pwd)"

echo "🏗  DCC Lending Protocol — Local Setup"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# 1. Install dependencies
echo ""
echo "📦 Installing dependencies..."
cd "$ROOT_DIR"
pnpm install

# 2. Build shared packages
echo ""
echo "🔨 Building shared packages..."
pnpm --filter dcc-lend-config build
pnpm --filter dcc-lend-sdk build

# 3. Run tests
echo ""
echo "🧪 Running unit tests..."
pnpm --filter dcc-lend-sdk test

# 4. Start PostgreSQL (if Docker is available)
if command -v docker &>/dev/null; then
  echo ""
  echo "🐘 Starting PostgreSQL..."
  docker run -d \
    --name dcc-postgres-dev \
    -e POSTGRES_DB=dcc_lend \
    -e POSTGRES_USER=dcc \
    -e POSTGRES_PASSWORD=dcc_local_dev \
    -p 5432:5432 \
    postgres:16-alpine 2>/dev/null || echo "PostgreSQL container already running"

  # Wait for it
  sleep 3

  echo ""
  echo "📊 Running database migrations..."
  DATABASE_URL="postgresql://dcc:dcc_local_dev@localhost:5432/dcc_lend" \
    pnpm --filter dcc-lend-indexer run db:migrate
else
  echo ""
  echo "⚠️  Docker not found — skipping PostgreSQL setup"
  echo "   Install Docker or set up PostgreSQL manually"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ Setup complete!"
echo ""
echo "Quick start commands:"
echo "  pnpm --filter dcc-lend-sdk test:watch   # Watch tests"
echo "  pnpm --filter dcc-lend-web dev           # Start frontend"
echo "  pnpm --filter dcc-lend-indexer dev        # Start indexer"
echo ""
echo "Environment variables needed (create .env):"
echo "  NODE_URL=https://nodes-testnet.wavesnodes.com"
echo "  CONTRACT_ADDRESS=<your-contract-address>"
echo "  DATABASE_URL=postgresql://dcc:dcc_local_dev@localhost:5432/dcc_lend"
