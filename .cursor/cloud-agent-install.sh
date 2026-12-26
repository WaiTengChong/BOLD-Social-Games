#!/usr/bin/env bash
set -euo pipefail

export PATH="/opt/homebrew/opt/postgresql@16/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"

npm ci

( cd sg-api && npm ci && npm run build )

if [[ ! -f .env ]]; then
  cp .env.example .env
  # ponytail: .env.example mentions 3002; local sg-api defaults to 3001
  gsed -i 's|localhost:3002|localhost:3001|' .env 2>/dev/null || sed -i '' 's|localhost:3002|localhost:3001|' .env
fi

if [[ ! -f sg-api/.env ]]; then
  cp sg-api/.env.example sg-api/.env
  # ponytail: compose maps 5434; brew postgres listens on 5432
  gsed -i 's|:5434/|:5432/|' sg-api/.env 2>/dev/null || sed -i '' 's|:5434/|:5432/|' sg-api/.env
fi

PGDATA="/opt/homebrew/var/postgresql@16"
if ! brew services list 2>/dev/null | awk '$1=="postgresql@16"{print $2}' | grep -qx started; then
  pg_ctl -D "$PGDATA" status >/dev/null 2>&1 || pg_ctl -D "$PGDATA" -l /tmp/pg-install.log start
fi

for _ in $(seq 1 60); do
  pg_isready -q && break
  sleep 1
done
pg_isready -q

psql postgres -v ON_ERROR_STOP=1 -tc "SELECT 1 FROM pg_roles WHERE rolname = 'bold'" | grep -q 1 \
  || psql postgres -v ON_ERROR_STOP=1 -c "CREATE USER bold WITH PASSWORD 'bold' CREATEDB;"
psql postgres -v ON_ERROR_STOP=1 -tc "SELECT 1 FROM pg_database WHERE datname = 'social_games'" | grep -q 1 \
  || createdb -O bold social_games

( cd sg-api && npm run db:setup )

# ponytail: stop Postgres before the environment build snapshot; start.sh uses brew services.
if pg_ctl -D "$PGDATA" status >/dev/null 2>&1; then
  pg_ctl -D "$PGDATA" stop -m fast || true
fi
brew services stop postgresql@16 2>/dev/null || true