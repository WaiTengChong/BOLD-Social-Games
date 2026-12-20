#!/usr/bin/env bash
set -euo pipefail
export PATH="/opt/homebrew/opt/postgresql@16/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"

brew services start postgresql@16 2>/dev/null || true
sleep 1

if ! tmux has-session -t sg-api 2>/dev/null; then
  tmux new-session -d -s sg-api \
    "cd sg-api && DATABASE_URL=postgres://bold:bold@localhost:5432/social_games JWT_SECRET=${SG_JWT_SECRET:-bold-sg-dev-change-in-production} PORT=3001 CORS_ORIGINS=http://localhost:4321,http://127.0.0.1:4321 npm run start 2>&1 | tee /tmp/sg-api.log"
fi

if ! tmux has-session -t astro 2>/dev/null; then
  tmux new-session -d -s astro \
    "set -a && [ -f .env ] && . ./.env; set +a; npm run dev -- --host 0.0.0.0 --port 4321 2>&1 | tee /tmp/astro-dev.log"
fi