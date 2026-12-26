#!/usr/bin/env bash
set -euo pipefail

export PATH="/opt/homebrew/opt/postgresql@16/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"

TMUX_CFG=/exec-daemon/tmux.portal.conf
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"

# ponytail: keep the VM awake while agents run; platform hibernation is separate
if ! pgrep -f 'caffeinate -dims' >/dev/null 2>&1; then
  caffeinate -dims >/dev/null 2>&1 &
fi

brew services start postgresql@16 2>/dev/null || true
for _ in $(seq 1 60); do
  pg_isready -q && break
  sleep 1
done

start_tmux() {
  local name=$1
  local cmd=$2
  if tmux -f "$TMUX_CFG" has-session -t "=$name" 2>/dev/null; then
    return 0
  fi
  tmux -f "$TMUX_CFG" new-session -d -s "$name" -c "$REPO_ROOT" -- "${SHELL:-zsh}" -l -c "$cmd"
}

start_tmux sg-api \
  'export PATH="/opt/homebrew/opt/postgresql@16/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"; cd sg-api && exec npm run start'

start_tmux astro-dev \
  'export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"; exec npm run dev -- --host 0.0.0.0 --port 4321'

uu_app=''
for candidate in "/Applications/UURemote.app" "/Applications/网易UU远程.app" "/Applications/UU远程.app"; do
  if [[ -d "$candidate" ]]; then
    uu_app="$candidate"
    break
  fi
done
if [[ -n "$uu_app" ]] && ! pgrep -f '网易UU远程|UU远程|uuyc' >/dev/null 2>&1; then
  open -a "$uu_app" || open "$uu_app"
fi