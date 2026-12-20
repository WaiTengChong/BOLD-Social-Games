#!/usr/bin/env bash
set -euo pipefail
export PATH="/opt/homebrew/opt/postgresql@16/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"

npm ci
( cd sg-api && npm ci && npm run build )

if [ ! -f .env ]; then
  cp .env.example .env
fi
if grep -q 'localhost:3002' .env 2>/dev/null; then
  gsed -i 's|localhost:3002|localhost:3001|' .env 2>/dev/null || sed -i '' 's|localhost:3002|localhost:3001|' .env
fi

brew services start postgresql@16
sleep 2
psql postgres -tc "SELECT 1 FROM pg_roles WHERE rolname='bold'" | grep -q 1 \
  || psql postgres -c "CREATE USER bold WITH PASSWORD 'bold' CREATEDB SUPERUSER"
psql postgres -tc "SELECT 1 FROM pg_database WHERE datname='social_games'" | grep -q 1 \
  || psql postgres -c "CREATE DATABASE social_games OWNER bold"

(
  cd sg-api
  DATABASE_URL="postgres://bold:bold@localhost:5432/social_games" \
  JWT_SECRET="${SG_JWT_SECRET:-bold-sg-dev-change-in-production}" \
  npm run db:setup
)