#!/usr/bin/env bash
# -----------------------------------------------------------------------------
# DEVELOPMENT ONLY — Reset the local DB to a clean seeded state.
# Drops all tables via Prisma, re-runs migrations, re-runs seed.
# -----------------------------------------------------------------------------
set -euo pipefail

if [ "${NODE_ENV:-}" = "production" ]; then
  echo "Refusing to run reset in production." >&2
  exit 1
fi

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT_DIR/backend"

echo "Resetting Prisma migrations + DB..."
npx prisma migrate reset --force --skip-seed

echo "Generating Prisma client..."
npx prisma generate

echo "Running seed..."
npm run seed

echo "Done."
