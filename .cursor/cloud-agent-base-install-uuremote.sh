#!/usr/bin/env bash
# Optional: called from environment baseInstall (not from repo install).
set -euo pipefail

export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

for candidate in "/Applications/UURemote.app" "/Applications/网易UU远程.app" "/Applications/UU远程.app"; do
  [[ -d "$candidate" ]] && exit 0
done

tmpdir="$(mktemp -d)"
trap 'rm -rf "$tmpdir"' EXIT

pkg="$tmpdir/uu-remote.pkg"
curl -fsSL -o "$pkg" -L "https://api.nrd.nie.163.com/api/v1/release/dl/4?channel=gwqd"
sudo installer -pkg "$pkg" -target /